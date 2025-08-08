/**
 * 数据库连接和初始化模块
 */
import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 数据库文件路径
const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../../data/cloudrive.db');

// 确保数据目录存在
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// 创建数据库连接
const db = new Database(DB_PATH);

// 启用外键约束
db.pragma('foreign_keys = ON');

// 设置WAL模式以提高并发性能
db.pragma('journal_mode = WAL');

/**
 * 初始化数据库表结构
 */
export function initDatabase(): void {
  try {
    // 读取初始化SQL文件
    const initSqlPath = path.join(__dirname, 'init.sql');
    const initSql = fs.readFileSync(initSqlPath, 'utf-8');
    
    // 执行初始化SQL
    db.exec(initSql);
    
    console.log('数据库初始化完成');
  } catch (error) {
    console.error('数据库初始化失败:', error);
    throw error;
  }
}

/**
 * 获取数据库连接
 */
export function getDatabase(): Database.Database {
  return db;
}

/**
 * 关闭数据库连接
 */
export function closeDatabase(): void {
  try {
    db.close();
    console.log('数据库连接已关闭');
  } catch (error) {
    console.error('关闭数据库连接失败:', error);
  }
}

// 进程退出时关闭数据库连接
process.on('exit', closeDatabase);
process.on('SIGINT', closeDatabase);
process.on('SIGTERM', closeDatabase);

export default db;