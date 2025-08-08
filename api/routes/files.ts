/**
 * 文件管理路由
 */
import { Router, Request, Response } from 'express';
import multer from 'multer';
import { authenticateToken } from '../utils/jwt.js';
import {
  getFolderContents,
  createFolder,
  uploadFile,
  getFileInfo,
  deleteFile,
  deleteFolder,
  renameFile,
  renameFolder
} from '../services/fileService.js';
import { File as FileItem, Folder as FolderItem } from '../models/types.js';
import { AuthRequest } from '../utils/jwt.js';

const router = Router();

// 配置multer用于文件上传
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB
    files: 10 // 最多10个文件
  },
  fileFilter: (req, file, cb) => {
    // 允许所有文件类型，但可以在这里添加限制
    cb(null, true);
  }
});

// 获取文件夹内容
router.get('/folders/:folderId?', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const { folderId } = req.params;
    const userId = req.user!.userId;

    const result = getFolderContents(userId, folderId);

    if (result.success) {
      res.json({
        success: true,
        data: {
          folders: result.folders || [],
          files: result.files || []
        }
      });
    } else {
      res.status(404).json({
        success: false,
        message: result.message
      });
    }
  } catch (error) {
    console.error('获取文件夹内容失败:', error);
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    });
  }
});

// 创建文件夹
router.post('/folders', authenticateToken, (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: '未认证用户'
      });
    }

    const { name, parentId } = req.body;
    const result = createFolder(req.user.userId, name, parentId);

    if (result.success) {
      res.status(201).json({
        success: true,
        message: result.message,
        folder: result.folder
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.message
      });
    }
  } catch (error) {
    console.error('创建文件夹错误:', error);
    res.status(500).json({
      success: false,
      error: '服务器内部错误'
    });
  }
});

// 文件上传
router.post('/upload', authenticateToken, upload.array('files', 10), async (req: AuthRequest, res: Response) => {
  try {
    const files = req.files as Express.Multer.File[];
    const { folderId } = req.body;
    const userId = req.user!.userId;

    if (!files || files.length === 0) {
      return res.status(400).json({
        success: false,
        message: '没有选择文件'
      });
    }

    const uploadResults = [];
    const errors = [];

    for (const file of files) {
      const result = await uploadFile(userId, file, folderId);
      if (result.success) {
        uploadResults.push(result.file);
      } else {
        errors.push({ filename: file.originalname, error: result.message });
      }
    }

    if (uploadResults.length > 0) {
      res.json({
        success: true,
        data: {
          uploaded: uploadResults,
          errors: errors
        },
        message: `成功上传 ${uploadResults.length} 个文件${errors.length > 0 ? `，${errors.length} 个文件上传失败` : ''}`
      });
    } else {
      res.status(400).json({
        success: false,
        message: '所有文件上传失败',
        errors: errors
      });
    }
  } catch (error) {
    console.error('文件上传失败:', error);
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    });
  }
});

// 下载文件
router.get('/download/:fileId', authenticateToken, (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: '未认证用户'
      });
    }

    const { fileId } = req.params;
    const result = getFileInfo(req.user.userId, fileId);

    if (result.success && result.file) {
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
              error: '文件下载失败'
            });
          }
        }
      });
    } else {
      res.status(404).json({
        success: false,
        error: result.message
      });
    }
  } catch (error) {
    console.error('文件下载错误:', error);
    res.status(500).json({
      success: false,
      error: '服务器内部错误'
    });
  }
});

// 删除文件
router.delete('/files/:fileId', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { fileId } = req.params;
    const userId = req.user!.userId;

    const result = await deleteFile(userId, fileId);

    if (result.success) {
      res.json({
        success: true,
        message: result.message
      });
    } else {
      res.status(404).json({
        success: false,
        message: result.message
      });
    }
  } catch (error) {
    console.error('删除文件失败:', error);
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    });
  }
});

// 删除文件夹
router.delete('/folders/:folderId', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { folderId } = req.params;
    const userId = req.user!.userId;

    const result = await deleteFolder(userId, folderId);

    if (result.success) {
      res.json({
        success: true,
        message: result.message
      });
    } else {
      res.status(404).json({
        success: false,
        message: result.message
      });
    }
  } catch (error) {
    console.error('删除文件夹失败:', error);
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    });
  }
});

// 重命名文件
router.put('/files/:fileId/rename', authenticateToken, (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: '未认证用户'
      });
    }

    const { fileId } = req.params;
    const { name } = req.body;
    const result = renameFile(req.user.userId, fileId, name);

    if (result.success) {
      res.json({
        success: true,
        message: result.message,
        file: result.file
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.message
      });
    }
  } catch (error) {
    console.error('重命名文件错误:', error);
    res.status(500).json({
      success: false,
      error: '服务器内部错误'
    });
  }
});

// 重命名文件夹
router.put('/folders/:folderId/rename', authenticateToken, (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: '未认证用户'
      });
    }

    const { folderId } = req.params;
    const { name } = req.body;
    const result = renameFolder(req.user.userId, folderId, name);

    if (result.success) {
      res.json({
        success: true,
        message: result.message,
        folder: result.folder
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.message
      });
    }
  } catch (error) {
    console.error('重命名文件夹错误:', error);
    res.status(500).json({
      success: false,
      error: '服务器内部错误'
    });
  }
});

// 获取文件信息
router.get('/files/:fileId/info', authenticateToken, (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: '未认证用户'
      });
    }

    const { fileId } = req.params;
    const result = getFileInfo(req.user.userId, fileId);

    if (result.success && result.file) {
      const { path, ...fileInfo } = result.file; // 不返回文件路径
      res.json({
        success: true,
        file: fileInfo
      });
    } else {
      res.status(404).json({
        success: false,
        error: result.message
      });
    }
  } catch (error) {
    console.error('获取文件信息错误:', error);
    res.status(500).json({
      success: false,
      error: '服务器内部错误'
    });
  }
});

export default router;