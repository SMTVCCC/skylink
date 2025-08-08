# 🌤️ SkyLink Cloud Drive

<div align="center">
  <img src="public/favicon.svg" alt="SkyLink Logo" width="120" height="120">
  <h3>现代化云盘应用 - 优雅、安全、高效</h3>
  <p>基于 React + Express 构建的全栈云存储解决方案</p>
  
  [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
  [![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
  [![React](https://img.shields.io/badge/React-18+-blue.svg)](https://reactjs.org/)
  [![TypeScript](https://img.shields.io/badge/TypeScript-5+-blue.svg)](https://www.typescriptlang.org/)
</div>

## ✨ 功能特性

### 🔐 用户认证系统
- **安全登录注册** - JWT Token 认证，bcrypt 密码加密
- **会话管理** - 多设备登录状态管理
- **个人中心** - 用户信息管理，存储空间统计

### 📁 文件管理
- **拖拽上传** - 支持多文件同时上传，实时进度显示
- **文件预览** - 图片、文档、视频在线预览
- **文件夹管理** - 创建、重命名、删除文件夹
- **批量操作** - 多选文件进行批量删除、移动
- **存储配额** - 用户存储空间限制和使用统计

### 🔗 文件分享
- **分享链接** - 生成安全的文件分享链接
- **访问控制** - 设置有效期和访问密码
- **分享统计** - 查看下载次数和访问记录

### 🎨 设计特色
- **SkyLink 风格** - 蓝色渐变主题，云朵浮动动画
- **响应式设计** - 完美适配桌面端和移动端
- **现代化 UI** - 卡片式布局，优雅的交互动效
- **暗色模式** - 支持明暗主题切换

## 🚀 快速开始

### 环境要求

- Node.js 18+
- npm 或 yarn
- SQLite 3

### 本地开发

1. **克隆项目**
```bash
git clone https://github.com/your-username/skylink-cloud-drive.git
cd skylink-cloud-drive
```

2. **安装依赖**
```bash
npm install
```

3. **环境配置**
```bash
cp .env.example .env
```

编辑 `.env` 文件：
```env
# 服务器配置
PORT=3001
NODE_ENV=development

# JWT 密钥
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=7d

# 数据库配置
DATABASE_PATH=./data/cloudrive.db

# 文件存储配置
UPLOADS_DIR=./uploads
MAX_FILE_SIZE=104857600
MAX_STORAGE_PER_USER=1073741824
```

4. **初始化数据库**
```bash
npm run db:init
```

5. **启动开发服务器**
```bash
# 启动后端 API 服务器
npm run dev:api

# 启动前端开发服务器
npm run dev
```

6. **访问应用**
- 前端：http://localhost:5173
- 后端 API：http://localhost:3001

## 🌐 服务器部署

### 方式一：传统服务器部署

#### 1. 服务器准备
```bash
# 更新系统
sudo apt update && sudo apt upgrade -y

# 安装 Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# 安装 PM2
npm install -g pm2

# 安装 Nginx
sudo apt install nginx -y
```

#### 2. 部署应用
```bash
# 克隆项目
git clone https://github.com/your-username/skylink-cloud-drive.git
cd skylink-cloud-drive

# 安装依赖
npm install

# 构建前端
npm run build

# 配置环境变量
cp .env.example .env
# 编辑 .env 文件，设置生产环境配置

# 初始化数据库
npm run db:init

# 使用 PM2 启动后端服务
pm2 start ecosystem.config.js
```

#### 3. Nginx 配置
创建 `/etc/nginx/sites-available/skylink`：
```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    # 前端静态文件
    location / {
        root /path/to/skylink-cloud-drive/dist;
        try_files $uri $uri/ /index.html;
    }
    
    # API 代理
    location /api {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
    
    # 文件上传大小限制
    client_max_body_size 100M;
}
```

启用站点：
```bash
sudo ln -s /etc/nginx/sites-available/skylink /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

#### 4. SSL 证书（可选）
```bash
# 安装 Certbot
sudo apt install certbot python3-certbot-nginx -y

# 获取 SSL 证书
sudo certbot --nginx -d your-domain.com
```

### 方式二：Docker 部署

#### 1. 使用 Docker Compose
```yaml
# docker-compose.yml
version: '3.8'

services:
  skylink:
    build: .
    ports:
      - "3001:3001"
    environment:
      - NODE_ENV=production
      - JWT_SECRET=your-super-secret-jwt-key
      - DATABASE_PATH=/app/data/cloudrive.db
    volumes:
      - ./data:/app/data
      - ./uploads:/app/uploads
    restart: unless-stopped

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./dist:/usr/share/nginx/html
    depends_on:
      - skylink
    restart: unless-stopped
```

#### 2. 启动服务
```bash
docker-compose up -d
```

### 方式三：Vercel 部署

1. **前端部署到 Vercel**
```bash
# 安装 Vercel CLI
npm i -g vercel

# 部署
vercel --prod
```

2. **后端部署到 Railway/Render**
- 连接 GitHub 仓库
- 设置环境变量
- 自动部署

## 📁 项目结构

```
skylink-cloud-drive/
├── api/                    # 后端 API
│   ├── routes/            # 路由定义
│   ├── services/          # 业务逻辑
│   ├── models/            # 数据模型
│   ├── utils/             # 工具函数
│   └── database/          # 数据库配置
├── src/                   # 前端源码
│   ├── components/        # React 组件
│   ├── pages/             # 页面组件
│   ├── stores/            # 状态管理
│   ├── hooks/             # 自定义 Hooks
│   └── utils/             # 工具函数
├── public/                # 静态资源
├── uploads/               # 文件上传目录
├── data/                  # 数据库文件
└── dist/                  # 构建输出
```

## 🔧 API 文档

### 认证接口

| 方法 | 路径 | 描述 |
|------|------|------|
| POST | `/api/auth/register` | 用户注册 |
| POST | `/api/auth/login` | 用户登录 |
| POST | `/api/auth/logout` | 用户登出 |
| GET | `/api/auth/profile` | 获取用户信息 |
| PUT | `/api/auth/profile` | 更新用户信息 |

### 文件管理接口

| 方法 | 路径 | 描述 |
|------|------|------|
| GET | `/api/files` | 获取文件列表 |
| POST | `/api/files/upload` | 上传文件 |
| GET | `/api/files/:id/download` | 下载文件 |
| DELETE | `/api/files/:id` | 删除文件 |
| POST | `/api/folders` | 创建文件夹 |

### 分享接口

| 方法 | 路径 | 描述 |
|------|------|------|
| POST | `/api/files/:id/share` | 创建分享链接 |
| GET | `/api/share/:shareId` | 访问分享文件 |
| GET | `/api/shares` | 获取我的分享 |

## 🛠️ 开发指南

### 技术栈

**前端**
- React 18 + TypeScript
- Vite 构建工具
- TailwindCSS 样式框架
- Zustand 状态管理
- React Router 路由管理

**后端**
- Node.js + Express
- TypeScript
- SQLite 数据库
- JWT 认证
- Multer 文件上传

### 代码规范

```bash
# 代码格式化
npm run format

# 代码检查
npm run lint

# 类型检查
npm run type-check
```

### 测试

```bash
# 运行测试
npm test

# 测试覆盖率
npm run test:coverage
```

## 🤝 贡献指南

1. Fork 项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 打开 Pull Request

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。

## 🙏 致谢

- [React](https://reactjs.org/) - 用户界面库
- [Express](https://expressjs.com/) - Web 应用框架
- [TailwindCSS](https://tailwindcss.com/) - CSS 框架
- [SQLite](https://www.sqlite.org/) - 数据库引擎

## 📞 联系方式

- 项目链接：[https://github.com/your-username/skylink-cloud-drive](https://github.com/your-username/skylink-cloud-drive)
- 问题反馈：[Issues](https://github.com/your-username/skylink-cloud-drive/issues)

---

<div align="center">
  <p>如果这个项目对你有帮助，请给它一个 ⭐️</p>
  <p>Made with ❤️ by SkyLink Team</p>
</div>