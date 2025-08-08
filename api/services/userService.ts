/**
 * 用户服务模块
 */
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../database/index.js';
import { User, UserResponse, RegisterRequest, LoginRequest, UserRole } from '../models/types.js';
import { generateToken } from '../utils/jwt.js';

const db = getDatabase();

/**
 * 用户注册
 */
export async function registerUser(userData: RegisterRequest): Promise<{ success: boolean; user?: UserResponse; message?: string }> {
  try {
    const { email, username, password, confirmPassword } = userData;

    // 验证输入
    if (!email || !username || !password || !confirmPassword) {
      return { success: false, message: '所有字段都是必填的' };
    }

    if (password !== confirmPassword) {
      return { success: false, message: '两次输入的密码不一致' };
    }

    if (password.length < 6 || password.length > 20) {
      return { success: false, message: '密码长度必须在6-20位之间' };
    }

    if (username.length < 3 || username.length > 20) {
      return { success: false, message: '用户名长度必须在3-20位之间' };
    }

    // 验证邮箱格式
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return { success: false, message: '邮箱格式不正确' };
    }

    // 检查邮箱是否已存在
    const existingEmail = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existingEmail) {
      return { success: false, message: '该邮箱已被注册' };
    }

    // 检查用户名是否已存在
    const existingUsername = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
    if (existingUsername) {
      return { success: false, message: '该用户名已被使用' };
    }

    // 加密密码
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // 创建用户
    const userId = uuidv4();
    const now = new Date().toISOString();

    const insertUser = db.prepare(`
      INSERT INTO users (id, email, username, password_hash, role, storage_used, storage_limit, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertUser.run(userId, email, username, passwordHash, UserRole.USER, 0, 1073741824, now, now);

    // 为用户创建根文件夹
    const rootFolderId = uuidv4();
    const insertRootFolder = db.prepare(`
      INSERT INTO folders (id, name, parent_id, path, user_id, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    insertRootFolder.run(rootFolderId, 'root', null, '/', userId, now, now);

    // 返回用户信息（不包含密码）
    const user: UserResponse = {
      id: userId,
      email,
      username,
      role: UserRole.USER,
      storage_used: 0,
      storage_limit: 1073741824,
      created_at: now,
      updated_at: now
    };

    return { success: true, user, message: '注册成功' };
  } catch (error) {
    console.error('用户注册失败:', error);
    return { success: false, message: '注册失败，请稍后重试' };
  }
}

/**
 * 用户登录
 */
export async function loginUser(loginData: LoginRequest): Promise<{ success: boolean; token?: string; user?: UserResponse; expiresIn?: number; message?: string }> {
  try {
    const { email, password } = loginData;

    if (!email || !password) {
      return { success: false, message: '邮箱和密码都是必填的' };
    }

    // 查找用户（支持邮箱或用户名登录）
    const user = db.prepare(`
      SELECT * FROM users WHERE email = ? OR username = ?
    `).get(email, email) as User;

    if (!user) {
      return { success: false, message: '用户不存在' };
    }

    // 验证密码
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      return { success: false, message: '密码错误' };
    }

    // 生成JWT token
    const token = generateToken({
      userId: user.id,
      email: user.email,
      username: user.username,
      role: user.role as UserRole
    });

    // 创建会话记录
    const sessionId = uuidv4();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(); // 7天后过期
    const now = new Date().toISOString();

    const insertSession = db.prepare(`
      INSERT INTO sessions (id, user_id, token, expires_at, created_at)
      VALUES (?, ?, ?, ?, ?)
    `);
    insertSession.run(sessionId, user.id, token, expiresAt, now);

    // 返回用户信息（不包含密码）
    const userResponse: UserResponse = {
      id: user.id,
      email: user.email,
      username: user.username,
      avatar: user.avatar,
      bio: user.bio,
      role: user.role as UserRole,
      storage_used: user.storage_used,
      storage_limit: user.storage_limit,
      created_at: user.created_at,
      updated_at: user.updated_at
    };

    return {
      success: true,
      token,
      user: userResponse,
      expiresIn: 7 * 24 * 60 * 60, // 7天（秒）
      message: '登录成功'
    };
  } catch (error) {
    console.error('用户登录失败:', error);
    return { success: false, message: '登录失败，请稍后重试' };
  }
}

/**
 * 用户登出
 */
export function logoutUser(token: string): { success: boolean; message: string } {
  try {
    // 删除会话记录
    const deleteSession = db.prepare('DELETE FROM sessions WHERE token = ?');
    const result = deleteSession.run(token);

    if (result.changes > 0) {
      return { success: true, message: '登出成功' };
    } else {
      return { success: false, message: '会话不存在' };
    }
  } catch (error) {
    console.error('用户登出失败:', error);
    return { success: false, message: '登出失败，请稍后重试' };
  }
}

/**
 * 获取用户信息
 */
export function getUserById(userId: string): UserResponse | null {
  try {
    const user = db.prepare(`
      SELECT id, email, username, avatar, bio, role, storage_used, storage_limit, created_at, updated_at
      FROM users WHERE id = ?
    `).get(userId) as UserResponse;

    return user || null;
  } catch (error) {
    console.error('获取用户信息失败:', error);
    return null;
  }
}

/**
 * 更新用户信息
 */
export function updateUser(userId: string, updateData: { username?: string; avatar?: string; bio?: string }): { success: boolean; user?: UserResponse; message?: string } {
  try {
    const { username, avatar, bio } = updateData;
    const updates: string[] = [];
    const values: any[] = [];

    if (username !== undefined) {
      // 检查用户名是否已被其他用户使用
      const existingUser = db.prepare('SELECT id FROM users WHERE username = ? AND id != ?').get(username, userId);
      if (existingUser) {
        return { success: false, message: '该用户名已被使用' };
      }
      updates.push('username = ?');
      values.push(username);
    }

    if (avatar !== undefined) {
      updates.push('avatar = ?');
      values.push(avatar);
    }

    if (bio !== undefined) {
      updates.push('bio = ?');
      values.push(bio);
    }

    if (updates.length === 0) {
      return { success: false, message: '没有要更新的字段' };
    }

    updates.push('updated_at = ?');
    values.push(new Date().toISOString());
    values.push(userId);

    const updateQuery = `UPDATE users SET ${updates.join(', ')} WHERE id = ?`;
    const updateUser = db.prepare(updateQuery);
    updateUser.run(...values);

    // 获取更新后的用户信息
    const updatedUser = getUserById(userId);
    if (updatedUser) {
      return { success: true, user: updatedUser, message: '用户信息更新成功' };
    } else {
      return { success: false, message: '更新失败' };
    }
  } catch (error) {
    console.error('更新用户信息失败:', error);
    return { success: false, message: '更新失败，请稍后重试' };
  }
}

/**
 * 清理过期会话
 */
export function cleanupExpiredSessions(): void {
  try {
    const now = new Date().toISOString();
    const deleteExpired = db.prepare('DELETE FROM sessions WHERE expires_at < ?');
    const result = deleteExpired.run(now);
    
    if (result.changes > 0) {
      console.log(`清理了 ${result.changes} 个过期会话`);
    }
  } catch (error) {
    console.error('清理过期会话失败:', error);
  }
}