/**
 * 文件管理状态管理
 */
import { create } from 'zustand';
import { useAuthStore } from './authStore';

export interface FileItem {
  id: string;
  name: string;
  type: 'file';
  size: number;
  mime_type: string;
  path: string;
  folder_id: string;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface FolderItem {
  id: string;
  name: string;
  type: 'folder';
  parent_id: string | null;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export type FileSystemItem = FileItem | FolderItem;

export interface FileState {
  currentFolderId: string | null;
  items: FileSystemItem[];
  selectedItems: string[];
  isLoading: boolean;
  error: string | null;
  uploadProgress: { [key: string]: number };
  breadcrumbs: { id: string; name: string }[];
}

export interface FileActions {
  setCurrentFolder: (folderId: string | null) => void;
  loadFolderContents: (folderId?: string) => Promise<void>;
  createFolder: (name: string, parentId?: string) => Promise<boolean>;
  uploadFiles: (files: FileList, folderId?: string) => Promise<boolean>;
  deleteItems: (itemIds: string[]) => Promise<boolean>;
  renameItem: (itemId: string, newName: string, isFolder: boolean) => Promise<boolean>;
  downloadFile: (fileId: string) => Promise<void>;
  selectItem: (itemId: string) => void;
  selectMultipleItems: (itemIds: string[]) => void;
  clearSelection: () => void;
  clearError: () => void;
  updateBreadcrumbs: (folderId: string | null) => Promise<void>;
}

type FileStore = FileState & FileActions;

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export const useFileStore = create<FileStore>((set, get) => ({
  // 状态
  currentFolderId: null,
  items: [],
  selectedItems: [],
  isLoading: false,
  error: null,
  uploadProgress: {},
  breadcrumbs: [],

  // 设置当前文件夹
  setCurrentFolder: (folderId: string | null) => {
    set({ currentFolderId: folderId });
    get().updateBreadcrumbs(folderId);
  },

  // 加载文件夹内容
  loadFolderContents: async (folderId?: string) => {
    const { token } = useAuthStore.getState();
    if (!token) return;

    set({ isLoading: true, error: null });

    try {
      const url = folderId 
        ? `${API_BASE_URL}/files/folders/${folderId}`
        : `${API_BASE_URL}/files/folders`;

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (data.success) {
        set({
          items: data.items || [],
          currentFolderId: folderId || null,
          isLoading: false,
          selectedItems: [],
        });
        await get().updateBreadcrumbs(folderId || null);
      } else {
        set({
          error: data.error || '加载文件夹内容失败',
          isLoading: false,
        });
      }
    } catch (error) {
      set({
        error: '网络错误，请稍后重试',
        isLoading: false,
      });
    }
  },

  // 创建文件夹
  createFolder: async (name: string, parentId?: string) => {
    const { token } = useAuthStore.getState();
    if (!token) return false;

    set({ isLoading: true, error: null });

    try {
      const response = await fetch(`${API_BASE_URL}/files/folders`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          parent_id: parentId || get().currentFolderId,
        }),
      });

      const data = await response.json();

      if (data.success) {
        // 重新加载当前文件夹内容
        await get().loadFolderContents(get().currentFolderId || undefined);
        return true;
      } else {
        set({
          error: data.error || '创建文件夹失败',
          isLoading: false,
        });
        return false;
      }
    } catch (error) {
      set({
        error: '网络错误，请稍后重试',
        isLoading: false,
      });
      return false;
    }
  },

  // 上传文件
  uploadFiles: async (files: FileList, folderId?: string) => {
    const { token } = useAuthStore.getState();
    if (!token) return false;

    const targetFolderId = folderId || get().currentFolderId;
    set({ error: null });

    try {
      const formData = new FormData();
      Array.from(files).forEach(file => {
        formData.append('files', file);
      });
      
      if (targetFolderId) {
        formData.append('folder_id', targetFolderId);
      }

      const response = await fetch(`${API_BASE_URL}/files/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (data.success) {
        // 重新加载当前文件夹内容
        await get().loadFolderContents(get().currentFolderId || undefined);
        return true;
      } else {
        set({
          error: data.error || '文件上传失败',
        });
        return false;
      }
    } catch (error) {
      set({
        error: '网络错误，请稍后重试',
      });
      return false;
    }
  },

  // 删除项目
  deleteItems: async (itemIds: string[]) => {
    const { token } = useAuthStore.getState();
    if (!token) return false;

    set({ isLoading: true, error: null });

    try {
      const deletePromises = itemIds.map(async (itemId) => {
        const item = get().items.find(i => i.id === itemId);
        if (!item) return false;

        const endpoint = item.type === 'folder' 
          ? `${API_BASE_URL}/files/folders/${itemId}`
          : `${API_BASE_URL}/files/files/${itemId}`;

        const response = await fetch(endpoint, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        const data = await response.json();
        return data.success;
      });

      const results = await Promise.all(deletePromises);
      const allSuccess = results.every(result => result);

      if (allSuccess) {
        // 重新加载当前文件夹内容
        await get().loadFolderContents(get().currentFolderId || undefined);
        set({ selectedItems: [] });
        return true;
      } else {
        set({
          error: '部分项目删除失败',
          isLoading: false,
        });
        return false;
      }
    } catch (error) {
      set({
        error: '网络错误，请稍后重试',
        isLoading: false,
      });
      return false;
    }
  },

  // 重命名项目
  renameItem: async (itemId: string, newName: string, isFolder: boolean) => {
    const { token } = useAuthStore.getState();
    if (!token) return false;

    set({ isLoading: true, error: null });

    try {
      const endpoint = isFolder
        ? `${API_BASE_URL}/files/folders/${itemId}/rename`
        : `${API_BASE_URL}/files/files/${itemId}/rename`;

      const response = await fetch(endpoint, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: newName }),
      });

      const data = await response.json();

      if (data.success) {
        // 重新加载当前文件夹内容
        await get().loadFolderContents(get().currentFolderId || undefined);
        return true;
      } else {
        set({
          error: data.error || '重命名失败',
          isLoading: false,
        });
        return false;
      }
    } catch (error) {
      set({
        error: '网络错误，请稍后重试',
        isLoading: false,
      });
      return false;
    }
  },

  // 下载文件
  downloadFile: async (fileId: string) => {
    const { token } = useAuthStore.getState();
    if (!token) return;

    try {
      const response = await fetch(`${API_BASE_URL}/files/download/${fileId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        
        // 从响应头获取文件名
        const contentDisposition = response.headers.get('Content-Disposition');
        const filename = contentDisposition
          ? contentDisposition.split('filename=')[1]?.replace(/"/g, '')
          : `file_${fileId}`;
        
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        set({ error: '文件下载失败' });
      }
    } catch (error) {
      set({ error: '网络错误，请稍后重试' });
    }
  },

  // 选择项目
  selectItem: (itemId: string) => {
    const { selectedItems } = get();
    const isSelected = selectedItems.includes(itemId);
    
    if (isSelected) {
      set({ selectedItems: selectedItems.filter(id => id !== itemId) });
    } else {
      set({ selectedItems: [...selectedItems, itemId] });
    }
  },

  // 选择多个项目
  selectMultipleItems: (itemIds: string[]) => {
    set({ selectedItems: itemIds });
  },

  // 清除选择
  clearSelection: () => {
    set({ selectedItems: [] });
  },

  // 清除错误
  clearError: () => {
    set({ error: null });
  },

  // 更新面包屑导航
  updateBreadcrumbs: async (folderId: string | null) => {
    if (!folderId) {
      set({ breadcrumbs: [{ id: '', name: '根目录' }] });
      return;
    }

    const { token } = useAuthStore.getState();
    if (!token) return;

    try {
      // 这里应该有一个API来获取文件夹路径
      // 暂时简化处理
      const breadcrumbs = [{ id: '', name: '根目录' }];
      
      // 如果有当前文件夹，添加到面包屑
      const currentFolder = get().items.find(item => item.id === folderId && item.type === 'folder') as FolderItem;
      if (currentFolder) {
        breadcrumbs.push({ id: currentFolder.id, name: currentFolder.name });
      }
      
      set({ breadcrumbs });
    } catch (error) {
      console.error('更新面包屑失败:', error);
    }
  },
}));