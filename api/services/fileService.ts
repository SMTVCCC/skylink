/**
 * 文件服务模块
 */
import fs from 'fs/promises';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../database/index.js';
import { File as FileItem, Folder as FolderItem, User } from '../models/types.js';

const db = getDatabase();

const UPLOAD_DIR = path.join(process.cwd(), 'uploads');

// 确保上传目录存在
try {
  await fs.access(UPLOAD_DIR);
} catch {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
}

/**
 * 获取用户的根文件夹ID
 */
export function getUserRootFolderId(userId: string): string | null {
  try {
    const rootFolder = db.prepare(`
      SELECT id FROM folders WHERE user_id = ? AND parent_id IS NULL
    `).get(userId) as { id: string } | undefined;
    
    return rootFolder?.id || null;
  } catch (error) {
    console.error('获取根文件夹失败:', error);
    return null;
  }
}

/**
 * 获取文件夹内容（文件和子文件夹）
 */
export function getFolderContents(userId: string, folderId?: string): { success: boolean; folders?: FolderItem[]; files?: FileItem[]; message?: string } {
  try {
    // 如果没有指定文件夹ID，获取根文件夹
    let targetFolderId = folderId;
    if (!targetFolderId) {
      targetFolderId = getUserRootFolderId(userId);
      if (!targetFolderId) {
        return { success: false, message: '根文件夹不存在' };
      }
    }

    // 验证文件夹是否属于当前用户
    const folder = db.prepare(`
      SELECT * FROM folders WHERE id = ? AND user_id = ?
    `).get(targetFolderId, userId) as FolderItem;

    if (!folder) {
      return { success: false, message: '文件夹不存在或无权访问' };
    }

    // 获取子文件夹
    const folders = db.prepare(`
      SELECT id, name, parent_id, path, created_at, updated_at
      FROM folders WHERE parent_id = ? AND user_id = ?
      ORDER BY name ASC
    `).all(targetFolderId, userId) as FolderItem[];

    // 获取文件
    const files = db.prepare(`
      SELECT id, name, original_name, size, mime_type, folder_id, created_at, updated_at
      FROM files WHERE folder_id = ? AND user_id = ?
      ORDER BY name ASC
    `).all(targetFolderId, userId) as FileItem[];

    return {
      success: true,
      folders,
      files
    };
  } catch (error) {
    console.error('获取文件夹内容失败:', error);
    return { success: false, message: '获取文件夹内容失败' };
  }
}

/**
 * 创建文件夹
 */
export function createFolder(userId: string, name: string, parentId?: string): { success: boolean; folder?: FolderItem; message?: string } {
  try {
    // 验证文件夹名称
    if (!name || name.trim().length === 0) {
      return { success: false, message: '文件夹名称不能为空' };
    }

    if (name.length > 255) {
      return { success: false, message: '文件夹名称过长' };
    }

    // 如果没有指定父文件夹，使用根文件夹
    let targetParentId = parentId;
    if (!targetParentId) {
      targetParentId = getUserRootFolderId(userId);
      if (!targetParentId) {
        return { success: false, message: '根文件夹不存在' };
      }
    }

    // 验证父文件夹是否存在且属于当前用户
    const parentFolder = db.prepare(`
      SELECT * FROM folders WHERE id = ? AND user_id = ?
    `).get(targetParentId, userId) as FolderItem;

    if (!parentFolder) {
      return { success: false, message: '父文件夹不存在或无权访问' };
    }

    // 检查同名文件夹是否已存在
    const existingFolder = db.prepare(`
      SELECT id FROM folders WHERE name = ? AND parent_id = ? AND user_id = ?
    `).get(name, targetParentId, userId);

    if (existingFolder) {
      return { success: false, message: '同名文件夹已存在' };
    }

    // 创建文件夹
    const folderId = uuidv4();
    const now = new Date().toISOString();
    const folderPath = parentFolder.path === '/' ? `/${name}` : `${parentFolder.path}/${name}`;

    const insertFolder = db.prepare(`
      INSERT INTO folders (id, name, parent_id, path, user_id, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    insertFolder.run(folderId, name, targetParentId, folderPath, userId, now, now);

    const folder: FolderItem = {
      id: folderId,
      name,
      parent_id: targetParentId,
      path: folderPath,
      user_id: userId,
      created_at: now,
      updated_at: now
    };

    return { success: true, folder, message: '文件夹创建成功' };
  } catch (error) {
    console.error('创建文件夹失败:', error);
    return { success: false, message: '创建文件夹失败' };
  }
}

/**
 * 上传文件
 */
export async function uploadFile(
  userId: string,
  file: Express.Multer.File,
  folderId?: string
): Promise<{ success: boolean; file?: FileItem; message?: string }> {
  try {
    // 如果没有指定文件夹，使用根文件夹
    let targetFolderId = folderId;
    if (!targetFolderId) {
      targetFolderId = getUserRootFolderId(userId);
      if (!targetFolderId) {
        return { success: false, message: '根文件夹不存在' };
      }
    }

    // 验证文件夹是否存在且属于当前用户
    const folder = db.prepare(`
      SELECT * FROM folders WHERE id = ? AND user_id = ?
    `).get(targetFolderId, userId) as FolderItem;

    if (!folder) {
      return { success: false, message: '文件夹不存在或无权访问' };
    }

    // 检查用户存储空间
    const user = db.prepare(`
      SELECT storage_used, storage_limit FROM users WHERE id = ?
    `).get(userId) as { storage_used: number; storage_limit: number };

    if (user.storage_used + file.size > user.storage_limit) {
      return { success: false, message: '存储空间不足' };
    }

    // 生成唯一文件名
    const fileId = uuidv4();
    const fileExtension = path.extname(file.originalname);
    const fileName = `${fileId}${fileExtension}`;
    const filePath = path.join(UPLOAD_DIR, fileName);

    // 保存文件到磁盘
    await fs.writeFile(filePath, file.buffer);

    // 保存文件信息到数据库
    const now = new Date().toISOString();
    const insertFile = db.prepare(`
      INSERT INTO files (id, name, original_name, size, mime_type, path, folder_id, user_id, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertFile.run(fileId, fileName, file.originalname, file.size, file.mimetype, filePath, targetFolderId, userId, now, now);

    // 更新用户存储使用量
    const updateStorage = db.prepare(`
      UPDATE users SET storage_used = storage_used + ? WHERE id = ?
    `);
    updateStorage.run(file.size, userId);

    const fileItem: FileItem = {
      id: fileId,
      name: fileName,
      original_name: file.originalname,
      size: file.size,
      mime_type: file.mimetype,
      path: filePath,
      folder_id: targetFolderId,
      user_id: userId,
      created_at: now,
      updated_at: now
    };

    return { success: true, file: fileItem, message: '文件上传成功' };
  } catch (error) {
    console.error('文件上传失败:', error);
    return { success: false, message: '文件上传失败' };
  }
}

/**
 * 获取文件信息（用于下载）
 */
export function getFileInfo(userId: string, fileId: string): { success: boolean; file?: FileItem; message?: string } {
  try {
    const file = db.prepare(`
      SELECT * FROM files WHERE id = ? AND user_id = ?
    `).get(fileId, userId) as FileItem;

    if (!file) {
      return { success: false, message: '文件不存在或无权访问' };
    }

    return { success: true, file };
  } catch (error) {
    console.error('获取文件信息失败:', error);
    return { success: false, message: '获取文件信息失败' };
  }
}

/**
 * 删除文件
 */
export async function deleteFile(userId: string, fileId: string): Promise<{ success: boolean; message?: string }> {
  try {
    // 获取文件信息
    const file = db.prepare(`
      SELECT * FROM files WHERE id = ? AND user_id = ?
    `).get(fileId, userId) as FileItem;

    if (!file) {
      return { success: false, message: '文件不存在或无权访问' };
    }

    // 从数据库删除文件记录
    const deleteFile = db.prepare(`
      DELETE FROM files WHERE id = ? AND user_id = ?
    `);
    deleteFile.run(fileId, userId);

    // 更新用户存储使用量
    const updateStorage = db.prepare(`
      UPDATE users SET storage_used = storage_used - ? WHERE id = ?
    `);
    updateStorage.run(file.size, userId);

    // 从磁盘删除文件
    try {
      await fs.unlink(file.path);
    } catch (error) {
      console.error('删除文件失败:', error);
    }

    return { success: true, message: '文件删除成功' };
  } catch (error) {
    console.error('删除文件失败:', error);
    return { success: false, message: '删除文件失败' };
  }
}

/**
 * 递归删除文件夹及其内容
 */
export async function deleteFolder(userId: string, folderId: string): Promise<{ success: boolean; message?: string }> {
  try {
    // 获取文件夹信息
    const folder = db.prepare(`
      SELECT * FROM folders WHERE id = ? AND user_id = ?
    `).get(folderId, userId) as FolderItem;

    if (!folder) {
      return { success: false, message: '文件夹不存在或无权访问' };
    }

    // 不能删除根文件夹
    if (!folder.parent_id) {
      return { success: false, message: '不能删除根文件夹' };
    }

    // 准备删除语句
    const deleteFiles = db.prepare(`
      DELETE FROM files WHERE folder_id = ? AND user_id = ?
    `);
    
    const deleteFolderStmt = db.prepare(`
      DELETE FROM folders WHERE id = ? AND user_id = ?
    `);

    // 递归删除子文件夹
    const subFolders = db.prepare(`
      SELECT id FROM folders WHERE parent_id = ? AND user_id = ?
    `).all(folderId, userId) as { id: string }[];

    for (const subFolder of subFolders) {
      const result = await deleteFolder(userId, subFolder.id);
      if (!result.success) {
        return result;
      }
    }

    // 删除文件夹中的所有文件
    const files = db.prepare(`
      SELECT id, file_path FROM files WHERE folder_id = ? AND user_id = ?
    `).all(folderId, userId) as { id: string; file_path: string }[];

    for (const file of files) {
      try {
        await fs.unlink(file.file_path);
      } catch (error) {
        console.error('删除文件失败:', error);
      }
    }

    // 删除数据库记录
    deleteFiles.run(folderId, userId);
    deleteFolderStmt.run(folderId, userId);

    return { success: true, message: '文件夹删除成功' };
  } catch (error) {
    console.error('删除文件夹失败:', error);
    return { success: false, message: '删除文件夹失败' };
  }
}

/**
 * 重命名文件
 */
export function renameFile(userId: string, fileId: string, newName: string): { success: boolean; file?: FileItem; message?: string } {
  try {
    // 验证新名称
    if (!newName || newName.trim().length === 0) {
      return { success: false, message: '文件名不能为空' };
    }

    if (newName.length > 255) {
      return { success: false, message: '文件名过长' };
    }

    // 获取文件信息
    const file = db.prepare(`
      SELECT * FROM files WHERE id = ? AND user_id = ?
    `).get(fileId, userId) as FileItem;

    if (!file) {
      return { success: false, message: '文件不存在或无权访问' };
    }

    // 更新文件名
    const now = new Date().toISOString();
    const updateFile = db.prepare(`
      UPDATE files SET original_name = ?, updated_at = ? WHERE id = ? AND user_id = ?
    `);
    updateFile.run(newName, now, fileId, userId);

    const updatedFile: FileItem = {
      ...file,
      original_name: newName,
      updated_at: now
    };

    return { success: true, file: updatedFile, message: '文件重命名成功' };
  } catch (error) {
    console.error('重命名文件失败:', error);
    return { success: false, message: '重命名文件失败' };
  }
}

/**
 * 重命名文件夹
 */
export function renameFolder(userId: string, folderId: string, newName: string): { success: boolean; folder?: FolderItem; message?: string } {
  try {
    // 验证新名称
    if (!newName || newName.trim().length === 0) {
      return { success: false, message: '文件夹名称不能为空' };
    }

    if (newName.length > 255) {
      return { success: false, message: '文件夹名称过长' };
    }

    // 获取文件夹信息
    const folder = db.prepare(`
      SELECT * FROM folders WHERE id = ? AND user_id = ?
    `).get(folderId, userId) as FolderItem;

    if (!folder) {
      return { success: false, message: '文件夹不存在或无权访问' };
    }

    // 不能重命名根文件夹
    if (!folder.parent_id) {
      return { success: false, message: '不能重命名根文件夹' };
    }

    // 检查同名文件夹是否已存在
    const existingFolder = db.prepare(`
      SELECT id FROM folders WHERE name = ? AND parent_id = ? AND user_id = ? AND id != ?
    `).get(newName, folder.parent_id, userId, folderId);

    if (existingFolder) {
      return { success: false, message: '同名文件夹已存在' };
    }

    // 更新文件夹名称和路径
    const now = new Date().toISOString();
    const parentFolder = db.prepare(`
      SELECT path FROM folders WHERE id = ?
    `).get(folder.parent_id) as { path: string };

    const newPath = parentFolder.path === '/' ? `/${newName}` : `${parentFolder.path}/${newName}`;

    const updateFolder = db.prepare(`
      UPDATE folders SET name = ?, path = ?, updated_at = ? WHERE id = ? AND user_id = ?
    `);
    updateFolder.run(newName, newPath, now, folderId, userId);

    const updatedFolder: FolderItem = {
      ...folder,
      name: newName,
      path: newPath,
      updated_at: now
    };

    return { success: true, folder: updatedFolder, message: '文件夹重命名成功' };
  } catch (error) {
    console.error('重命名文件夹失败:', error);
    return { success: false, message: '重命名文件夹失败' };
  }
}