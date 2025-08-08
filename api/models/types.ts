/**
 * 数据模型类型定义
 */

// 用户角色枚举
export enum UserRole {
  USER = 'user',
  ADMIN = 'admin'
}

// 用户接口
export interface User {
  id: string;
  email: string;
  username: string;
  password_hash: string;
  avatar?: string;
  bio?: string;
  role: UserRole;
  storage_used: number;
  storage_limit: number;
  created_at: string;
  updated_at: string;
}

// 用户注册请求
export interface RegisterRequest {
  email: string;
  username: string;
  password: string;
  confirmPassword: string;
}

// 用户登录请求
export interface LoginRequest {
  email: string;
  password: string;
  remember?: boolean;
}

// 用户响应（不包含密码）
export interface UserResponse {
  id: string;
  email: string;
  username: string;
  avatar?: string;
  bio?: string;
  role: UserRole;
  storage_used: number;
  storage_limit: number;
  created_at: string;
  updated_at: string;
}

// 会话接口
export interface Session {
  id: string;
  user_id: string;
  token: string;
  device_info?: string;
  ip_address?: string;
  expires_at: string;
  created_at: string;
}

// 文件夹接口
export interface Folder {
  id: string;
  name: string;
  parent_id?: string;
  path: string;
  user_id: string;
  created_at: string;
  updated_at: string;
}

// 文件接口
export interface File {
  id: string;
  name: string;
  original_name: string;
  mime_type: string;
  size: number;
  path: string;
  folder_id?: string;
  user_id: string;
  created_at: string;
  updated_at: string;
}

// 文件分享接口
export interface Share {
  id: string;
  file_id: string;
  share_id: string;
  password?: string;
  allow_download: boolean;
  expiry_date: string;
  download_count: number;
  created_at: string;
}

// 存储配置接口
export interface StorageConfig {
  id: number;
  total_space: number;
  used_space: number;
  max_file_size: number;
  updated_at: string;
}

// API响应基础接口
export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
}

// 登录响应
export interface LoginResponse {
  success: boolean;
  token?: string;
  user?: UserResponse;
  expiresIn?: number;
  message?: string;
}

// 文件上传响应
export interface FileUploadResponse {
  success: boolean;
  files?: File[];
  message?: string;
}

// 文件列表响应
export interface FileListResponse {
  success: boolean;
  files?: File[];
  folders?: Folder[];
  total?: number;
  currentPath?: string;
}

// 分享创建响应
export interface ShareCreateResponse {
  success: boolean;
  shareId?: string;
  shareUrl?: string;
  expiryDate?: string;
  message?: string;
}

// 分享访问响应
export interface ShareAccessResponse {
  success: boolean;
  file?: File;
  canDownload?: boolean;
  message?: string;
}

// JWT载荷接口
export interface JwtPayload {
  userId: string;
  email: string;
  username: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}

// 文件上传请求
export interface FileUploadRequest {
  folderId?: string;
  overwrite?: boolean;
}

// 文件夹创建请求
export interface FolderCreateRequest {
  name: string;
  parentId?: string;
}

// 分享创建请求
export interface ShareCreateRequest {
  expiryDays?: number;
  password?: string;
  allowDownload?: boolean;
}

// 用户更新请求
export interface UserUpdateRequest {
  username?: string;
  avatar?: string;
  bio?: string;
}