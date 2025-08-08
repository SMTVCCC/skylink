import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface ShareItem {
  id: string;
  share_id: string;
  has_password: boolean;
  allow_download: boolean;
  expiry_date: string;
  download_count: number;
  created_at: string;
  file_name: string;
  original_name: string;
  mime_type: string;
  size: number;
}

export interface ShareInfo {
  file: {
    id: string;
    name: string;
    original_name: string;
    mime_type: string;
    size: number;
    path: string;
  };
  canDownload: boolean;
  requiresPassword: boolean;
}

interface ShareState {
  shares: ShareItem[];
  currentShare: ShareInfo | null;
  loading: boolean;
  error: string | null;
  
  // Actions
  createShare: (fileId: string, options: {
    expiryDays?: number;
    password?: string;
    allowDownload?: boolean;
  }) => Promise<{ success: boolean; shareUrl?: string; message?: string }>;
  
  getMyShares: () => Promise<void>;
  
  accessShare: (shareId: string, password?: string) => Promise<{
    success: boolean;
    data?: ShareInfo;
    requiresPassword?: boolean;
    message?: string;
  }>;
  
  downloadSharedFile: (shareId: string, password?: string) => Promise<{
    success: boolean;
    message?: string;
  }>;
  
  deleteShare: (shareId: string) => Promise<{ success: boolean; message?: string }>;
  
  clearError: () => void;
  setCurrentShare: (share: ShareInfo | null) => void;
}

export const useShareStore = create<ShareState>()(
  persist(
    (set, get) => ({
      shares: [],
      currentShare: null,
      loading: false,
      error: null,

      createShare: async (fileId: string, options = {}) => {
        set({ loading: true, error: null });
        
        try {
          const response = await fetch('/api/shares', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({
              fileId,
              ...options
            })
          });

          const result = await response.json();
          
          if (result.success) {
            // 刷新分享列表
            get().getMyShares();
            set({ loading: false });
            return {
              success: true,
              shareUrl: result.data.shareUrl,
              message: result.message
            };
          } else {
            set({ loading: false, error: result.message });
            return { success: false, message: result.message };
          }
        } catch (error) {
          const message = '创建分享链接失败';
          set({ loading: false, error: message });
          return { success: false, message };
        }
      },

      getMyShares: async () => {
        set({ loading: true, error: null });
        
        try {
          const response = await fetch('/api/shares/my', {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
          });

          const result = await response.json();
          
          if (result.success) {
            set({ shares: result.data, loading: false });
          } else {
            set({ loading: false, error: result.message });
          }
        } catch (error) {
          set({ loading: false, error: '获取分享列表失败' });
        }
      },

      accessShare: async (shareId: string, password?: string) => {
        set({ loading: true, error: null });
        
        try {
          const url = new URL(`/api/shares/${shareId}`, window.location.origin);
          if (password) {
            url.searchParams.append('password', password);
          }

          const response = await fetch(url.toString());
          const result = await response.json();
          
          if (result.success) {
            set({ currentShare: result.data, loading: false });
            return {
              success: true,
              data: result.data
            };
          } else {
            set({ loading: false, error: result.message });
            return {
              success: false,
              requiresPassword: result.requiresPassword,
              message: result.message
            };
          }
        } catch (error) {
          const message = '访问分享链接失败';
          set({ loading: false, error: message });
          return { success: false, message };
        }
      },

      downloadSharedFile: async (shareId: string, password?: string) => {
        try {
          const url = new URL(`/api/shares/${shareId}/download`, window.location.origin);
          if (password) {
            url.searchParams.append('password', password);
          }

          const response = await fetch(url.toString());
          
          if (response.ok) {
            // 获取文件名
            const contentDisposition = response.headers.get('Content-Disposition');
            let filename = 'download';
            if (contentDisposition) {
              const matches = contentDisposition.match(/filename="(.+)"/);
              if (matches) {
                filename = decodeURIComponent(matches[1]);
              }
            }

            // 下载文件
            const blob = await response.blob();
            const downloadUrl = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = downloadUrl;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(downloadUrl);

            return { success: true };
          } else {
            const result = await response.json();
            return { success: false, message: result.message };
          }
        } catch (error) {
          return { success: false, message: '下载文件失败' };
        }
      },

      deleteShare: async (shareId: string) => {
        set({ loading: true, error: null });
        
        try {
          const response = await fetch(`/api/shares/${shareId}`, {
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
          });

          const result = await response.json();
          
          if (result.success) {
            // 从列表中移除
            set(state => ({
              shares: state.shares.filter(share => share.share_id !== shareId),
              loading: false
            }));
            return { success: true, message: result.message };
          } else {
            set({ loading: false, error: result.message });
            return { success: false, message: result.message };
          }
        } catch (error) {
          const message = '删除分享链接失败';
          set({ loading: false, error: message });
          return { success: false, message };
        }
      },

      clearError: () => set({ error: null }),
      setCurrentShare: (share: ShareInfo | null) => set({ currentShare: share })
    }),
    {
      name: 'share-storage',
      partialize: (state) => ({ shares: state.shares })
    }
  )
);