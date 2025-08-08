/**
 * 文件分享服务
 */
import { v4 as uuidv4 } from 'uuid';
import * as bcrypt from 'bcrypt';
import { getDatabase } from '../database/index.js';
import { Share, File } from '../models/types.js';

const db = getDatabase();

/**
 * 创建分享链接
 */
export const createShare = (
  userId: string,
  fileId: string,
  expiryDays: number = 7,
  password?: string,
  allowDownload: boolean = true
) => {
  try {
    // 检查文件是否存在且属于用户
    const file = db.prepare(`
      SELECT * FROM files WHERE id = ? AND user_id = ?
    `).get(fileId, userId) as File | undefined;

    if (!file) {
      return {
        success: false,
        message: '文件不存在或无权限访问'
      };
    }

    // 生成分享ID
    const shareId = uuidv4();
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + expiryDays);

    // 如果有密码，进行加密
    let hashedPassword: string | undefined;
    if (password) {
      hashedPassword = bcrypt.hashSync(password, 10);
    }

    // 插入分享记录
    const insertShare = db.prepare(`
      INSERT INTO shares (
        id, file_id, share_id, password, allow_download, 
        expiry_date, download_count, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, 0, datetime('now'))
    `);

    const shareDbId = uuidv4();
    insertShare.run(
      shareDbId,
      fileId,
      shareId,
      hashedPassword,
      allowDownload ? 1 : 0,
      expiryDate.toISOString()
    );

    return {
      success: true,
      shareId,
      expiryDate: expiryDate.toISOString(),
      message: '分享链接创建成功'
    };
  } catch (error) {
    console.error('创建分享链接失败:', error);
    return {
      success: false,
      message: '创建分享链接失败'
    };
  }
};

/**
 * 获取分享信息
 */
export const getShareInfo = (shareId: string) => {
  try {
    const share = db.prepare(`
      SELECT s.*, f.name, f.original_name, f.mime_type, f.size, f.path
      FROM shares s
      JOIN files f ON s.file_id = f.id
      WHERE s.share_id = ?
    `).get(shareId) as (Share & File) | undefined;

    if (!share) {
      return {
        success: false,
        message: '分享链接不存在'
      };
    }

    // 检查是否过期
    const now = new Date();
    const expiryDate = new Date(share.expiry_date);
    if (now > expiryDate) {
      return {
        success: false,
        message: '分享链接已过期'
      };
    }

    return {
      success: true,
      share,
      requiresPassword: !!share.password
    };
  } catch (error) {
    console.error('获取分享信息失败:', error);
    return {
      success: false,
      message: '获取分享信息失败'
    };
  }
};

/**
 * 访问分享链接
 */
export const accessShare = (
  shareId: string,
  password?: string,
  isDownload: boolean = false
) => {
  try {
    const shareInfo = getShareInfo(shareId);
    
    if (!shareInfo.success) {
      return shareInfo;
    }

    const share = shareInfo.share!;

    // 检查密码
    if (share.password) {
      if (!password) {
        return {
          success: false,
          message: '需要密码访问',
          requiresPassword: true
        };
      }

      const isPasswordValid = bcrypt.compareSync(password, share.password);
      if (!isPasswordValid) {
        return {
          success: false,
          message: '密码错误',
          requiresPassword: true
        };
      }
    }

    // 检查下载权限
    if (isDownload && !share.allow_download) {
      return {
        success: false,
        message: '不允许下载此文件'
      };
    }

    // 如果是下载，更新下载次数
    if (isDownload) {
      const updateDownloadCount = db.prepare(`
        UPDATE shares SET download_count = download_count + 1 WHERE share_id = ?
      `);
      updateDownloadCount.run(shareId);
    }

    return {
      success: true,
      file: {
        id: share.file_id,
        name: share.name,
        original_name: share.original_name,
        mime_type: share.mime_type,
        size: share.size,
        path: share.path
      },
      canDownload: share.allow_download,
      requiresPassword: false
    };
  } catch (error) {
    console.error('访问分享链接失败:', error);
    return {
      success: false,
      message: '访问分享链接失败'
    };
  }
};

/**
 * 获取用户的分享列表
 */
export const getUserShares = (userId: string) => {
  try {
    const shares = db.prepare(`
      SELECT 
        s.id,
        s.share_id,
        s.password IS NOT NULL as has_password,
        s.allow_download,
        s.expiry_date,
        s.download_count,
        s.created_at,
        f.name as file_name,
        f.original_name,
        f.mime_type,
        f.size
      FROM shares s
      JOIN files f ON s.file_id = f.id
      WHERE f.user_id = ?
      ORDER BY s.created_at DESC
    `).all(userId);

    return {
      success: true,
      shares
    };
  } catch (error) {
    console.error('获取用户分享列表失败:', error);
    return {
      success: false,
      message: '获取分享列表失败'
    };
  }
};

/**
 * 删除分享链接
 */
export const deleteShare = (userId: string, shareId: string) => {
  try {
    // 检查分享是否存在且属于用户
    const share = db.prepare(`
      SELECT s.* FROM shares s
      JOIN files f ON s.file_id = f.id
      WHERE s.share_id = ? AND f.user_id = ?
    `).get(shareId, userId);

    if (!share) {
      return {
        success: false,
        message: '分享链接不存在或无权限删除'
      };
    }

    // 删除分享记录
    const deleteShare = db.prepare(`
      DELETE FROM shares WHERE share_id = ?
    `);
    deleteShare.run(shareId);

    return {
      success: true,
      message: '分享链接删除成功'
    };
  } catch (error) {
    console.error('删除分享链接失败:', error);
    return {
      success: false,
      message: '删除分享链接失败'
    };
  }
};

/**
 * 清理过期的分享链接
 */
export const cleanupExpiredShares = () => {
  try {
    const deleteExpired = db.prepare(`
      DELETE FROM shares WHERE expiry_date < datetime('now')
    `);
    const result = deleteExpired.run();
    
    console.log(`清理了 ${result.changes} 个过期的分享链接`);
    return {
      success: true,
      deletedCount: result.changes
    };
  } catch (error) {
    console.error('清理过期分享链接失败:', error);
    return {
      success: false,
      message: '清理过期分享链接失败'
    };
  }
};