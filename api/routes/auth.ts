import { Router, Request, Response } from 'express';
import { registerUser, loginUser, logoutUser, getUserById, updateUser } from '../services/userService.js';
import { authenticateToken } from '../utils/jwt.js';
import { RegisterRequest, LoginRequest } from '../models/types.js';

const router = Router();

// 用户注册
router.post('/register', async (req: Request, res: Response) => {
  try {
    const registerData: RegisterRequest = req.body;
    const result = await registerUser(registerData);
    
    if (result.success) {
      res.status(201).json({
        success: true,
        message: result.message,
        user: result.user
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.message
      });
    }
  } catch (error) {
    console.error('注册接口错误:', error);
    res.status(500).json({
      success: false,
      error: '服务器内部错误'
    });
  }
});

// 用户登录
router.post('/login', async (req: Request, res: Response) => {
  try {
    const loginData: LoginRequest = req.body;
    const result = await loginUser(loginData);
    
    if (result.success) {
      res.json({
        success: true,
        message: result.message,
        token: result.token,
        user: result.user,
        expiresIn: result.expiresIn
      });
    } else {
      res.status(401).json({
        success: false,
        error: result.message
      });
    }
  } catch (error) {
    console.error('登录接口错误:', error);
    res.status(500).json({
      success: false,
      error: '服务器内部错误'
    });
  }
});

// 用户登出
router.post('/logout', authenticateToken, async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
      return res.status(400).json({
        success: false,
        error: '缺少访问令牌'
      });
    }
    
    const result = logoutUser(token);
    
    if (result.success) {
      res.json({
        success: true,
        message: result.message
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.message
      });
    }
  } catch (error) {
    console.error('登出接口错误:', error);
    res.status(500).json({
      success: false,
      error: '服务器内部错误'
    });
  }
});

// 获取当前用户信息
router.get('/me', authenticateToken, (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: '未认证用户'
      });
    }
    
    const user = getUserById(req.user.userId);
    
    if (user) {
      res.json({
        success: true,
        user
      });
    } else {
      res.status(404).json({
        success: false,
        error: '用户不存在'
      });
    }
  } catch (error) {
    console.error('获取用户信息错误:', error);
    res.status(500).json({
      success: false,
      error: '服务器内部错误'
    });
  }
});

// 更新用户信息
router.put('/profile', authenticateToken, (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: '未认证用户'
      });
    }
    
    const { username, avatar, bio } = req.body;
    const result = updateUser(req.user.userId, { username, avatar, bio });
    
    if (result.success) {
      res.json({
        success: true,
        message: result.message,
        user: result.user
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.message
      });
    }
  } catch (error) {
    console.error('更新用户信息错误:', error);
    res.status(500).json({
      success: false,
      error: '服务器内部错误'
    });
  }
});

// 验证token有效性
router.get('/verify', authenticateToken, (req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Token有效',
    user: req.user
  });
});

export default router;