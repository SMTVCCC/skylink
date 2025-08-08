/**
 * 文件分享路由
 */
import { Router, Request, Response } from 'express';
import { authenticateToken, AuthRequest } from '../utils/jwt.js';
import {
  createShare,
  getShareInfo,
  accessShare,
  deleteShare,
  getUserShares
} from '../services/shareService.js';

const router = Router();

// 创建分享链接
router.post('/', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const { fileId, expiryDays = 7, password, allowDownload = true } = req.body;
    const userId = req.user!.userId;

    if (!fileId) {
      return res.status(400).json({
        success: false,
        message: '文件ID不能为空'
      });
    }

    const result = createShare(userId, fileId, expiryDays, password, allowDownload);

    if (result.success) {
      res.status(201).json({
        success: true,
        data: {
          shareId: result.shareId,
          shareUrl: `${req.protocol}://${req.get('host')}/share/${result.shareId}`,
          expiryDate: result.expiryDate
        },
        message: '分享链接创建成功'
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.message
      });
    }
  } catch (error) {
    console.error('创建分享链接失败:', error);
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    });
  }
});

// 获取用户的分享列表
router.get('/my', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const result = getUserShares(userId);

    if (result.success) {
      res.json({
        success: true,
        data: result.shares
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.message
      });
    }
  } catch (error) {
    console.error('获取分享列表失败:', error);
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    });
  }
});

// 访问分享链接（获取分享信息）
router.get('/:shareId', (req: Request, res: Response) => {
  try {
    const { shareId } = req.params;
    const { password } = req.query;

    const result = accessShare(shareId, password as string);

    if (result.success && 'file' in result) {
      res.json({
        success: true,
        data: {
          file: result.file,
          canDownload: result.canDownload,
          requiresPassword: result.requiresPassword
        }
      });
    } else {
      res.status(result.requiresPassword ? 401 : 404).json({
        success: false,
        message: result.message,
        requiresPassword: result.requiresPassword
      });
    }
  } catch (error) {
    console.error('访问分享链接失败:', error);
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    });
  }
});

// 下载分享的文件
router.get('/:shareId/download', (req: Request, res: Response) => {
  try {
    const { shareId } = req.params;
    const { password } = req.query;

    const result = accessShare(shareId, password as string, true);

    if (result.success && 'file' in result && result.file) {
      const file = result.file;
      
      // 设置响应头
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(file.original_name)}"`);
      res.setHeader('Content-Type', file.mime_type);
      res.setHeader('Content-Length', file.size.toString());
      
      // 发送文件
      res.sendFile(file.path, (err) => {
        if (err) {
          console.error('文件下载错误:', err);
          if (!res.headersSent) {
            res.status(500).json({
              success: false,
              message: '文件下载失败'
            });
          }
        }
      });
    } else {
      res.status(result.requiresPassword ? 401 : 404).json({
        success: false,
        message: result.message,
        requiresPassword: result.requiresPassword
      });
    }
  } catch (error) {
    console.error('下载分享文件失败:', error);
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    });
  }
});

// 删除分享链接
router.delete('/:shareId', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const { shareId } = req.params;
    const userId = req.user!.userId;

    const result = deleteShare(userId, shareId);

    if (result.success) {
      res.json({
        success: true,
        message: '分享链接删除成功'
      });
    } else {
      res.status(404).json({
        success: false,
        message: result.message
      });
    }
  } catch (error) {
    console.error('删除分享链接失败:', error);
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    });
  }
});

export default router;