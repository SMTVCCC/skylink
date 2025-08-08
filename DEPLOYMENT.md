# 🚀 SkyLink Cloud Drive 部署指南

本文档详细介绍了 SkyLink Cloud Drive 的各种部署方式，包括开发环境、生产环境和云平台部署。

## 📋 部署前准备

### 系统要求

- **Node.js**: 18.0 或更高版本
- **npm**: 8.0 或更高版本
- **内存**: 最少 512MB，推荐 1GB+
- **存储**: 最少 1GB 可用空间
- **操作系统**: Linux (推荐 Ubuntu 20.04+), macOS, Windows

### 环境变量配置

复制环境变量模板：
```bash
cp .env.example .env
```

编辑 `.env` 文件，配置以下关键参数：

```env
# 必须修改的配置
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
NODE_ENV=production
PORT=3001

# 可选配置
MAX_FILE_SIZE=104857600          # 100MB
MAX_STORAGE_PER_USER=1073741824  # 1GB
CORS_ORIGIN=https://your-domain.com
```

## 🏠 本地开发部署

### 1. 克隆项目
```bash
git clone https://github.com/your-username/skylink-cloud-drive.git
cd skylink-cloud-drive
```

### 2. 安装依赖
```bash
npm install
```

### 3. 初始化数据库
```bash
npm run db:init
```

### 4. 启动开发服务器
```bash
npm run dev
```

访问 http://localhost:5173 查看应用。

## 🖥️ 传统服务器部署

### 方式一：直接部署

#### 1. 服务器环境准备

**Ubuntu/Debian:**
```bash
# 更新系统
sudo apt update && sudo apt upgrade -y

# 安装 Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# 验证安装
node --version
npm --version
```

**CentOS/RHEL:**
```bash
# 安装 Node.js
sudo dnf module install nodejs:18/common

# 或使用 NodeSource 仓库
curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -
sudo dnf install nodejs npm
```

#### 2. 部署应用

```bash
# 创建应用目录
sudo mkdir -p /var/www/skylink
sudo chown $USER:$USER /var/www/skylink
cd /var/www/skylink

# 克隆代码
git clone https://github.com/your-username/skylink-cloud-drive.git .

# 安装依赖
npm ci --only=production

# 构建前端
npm run build

# 配置环境变量
cp .env.example .env
# 编辑 .env 文件

# 初始化数据库
npm run db:init

# 创建必要目录
mkdir -p uploads data logs
```

#### 3. 使用 PM2 管理进程

```bash
# 安装 PM2
npm install -g pm2

# 启动应用
pm2 start ecosystem.config.js --env production

# 设置开机自启
pm2 startup
pm2 save

# 查看状态
pm2 status
pm2 logs
```

#### 4. 配置 Nginx 反向代理

**安装 Nginx:**
```bash
sudo apt install nginx -y
```

**创建站点配置:**
```bash
sudo nano /etc/nginx/sites-available/skylink
```

**配置内容:**
```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    # 前端静态文件
    location / {
        root /var/www/skylink/dist;
        try_files $uri $uri/ /index.html;
        
        # 缓存静态资源
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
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

**启用站点:**
```bash
sudo ln -s /etc/nginx/sites-available/skylink /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

#### 5. 配置 SSL 证书

**使用 Let's Encrypt:**
```bash
# 安装 Certbot
sudo apt install certbot python3-certbot-nginx -y

# 获取证书
sudo certbot --nginx -d your-domain.com

# 设置自动续期
sudo crontab -e
# 添加以下行：
# 0 12 * * * /usr/bin/certbot renew --quiet
```

### 方式二：使用 PM2 部署

#### 1. 配置部署

编辑 `ecosystem.config.js`：
```javascript
module.exports = {
  deploy: {
    production: {
      user: 'ubuntu',
      host: 'your-server-ip',
      ref: 'origin/main',
      repo: 'https://github.com/your-username/skylink-cloud-drive.git',
      path: '/var/www/skylink',
      'post-deploy': 'npm install && npm run build && pm2 reload ecosystem.config.js --env production'
    }
  }
};
```

#### 2. 执行部署

```bash
# 首次部署
pm2 deploy production setup
pm2 deploy production

# 后续更新
pm2 deploy production update
```

## 🐳 Docker 部署

### 方式一：单容器部署

```bash
# 构建镜像
docker build -t skylink-cloud-drive .

# 运行容器
docker run -d \
  --name skylink-app \
  -p 3001:3001 \
  -v $(pwd)/data:/app/data \
  -v $(pwd)/uploads:/app/uploads \
  -e NODE_ENV=production \
  -e JWT_SECRET=your-secret-key \
  skylink-cloud-drive
```

### 方式二：Docker Compose 部署

```bash
# 启动服务
docker-compose up -d

# 查看日志
docker-compose logs -f

# 停止服务
docker-compose down
```

### Docker 生产环境优化

**创建 docker-compose.prod.yml:**
```yaml
version: '3.8'

services:
  skylink-app:
    image: skylink-cloud-drive:latest
    restart: unless-stopped
    environment:
      - NODE_ENV=production
      - JWT_SECRET=${JWT_SECRET}
    volumes:
      - ./data:/app/data
      - ./uploads:/app/uploads
      - ./logs:/app/logs
    networks:
      - skylink-network
    deploy:
      resources:
        limits:
          memory: 512M
        reservations:
          memory: 256M

  nginx:
    image: nginx:alpine
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ./ssl:/etc/nginx/ssl:ro
      - ./dist:/usr/share/nginx/html:ro
    depends_on:
      - skylink-app
    networks:
      - skylink-network

networks:
  skylink-network:
    driver: bridge
```

## ☁️ 云平台部署

### Vercel 部署（前端）

#### 1. 安装 Vercel CLI
```bash
npm i -g vercel
```

#### 2. 部署
```bash
# 登录
vercel login

# 部署
vercel --prod
```

#### 3. 配置 vercel.json
```json
{
  "version": 2,
  "builds": [
    {
      "src": "package.json",
      "use": "@vercel/static-build",
      "config": {
        "distDir": "dist"
      }
    }
  ],
  "routes": [
    {
      "src": "/api/(.*)",
      "dest": "https://your-backend-url.com/api/$1"
    },
    {
      "src": "/(.*)",
      "dest": "/index.html"
    }
  ]
}
```

### Railway 部署（后端）

#### 1. 连接 GitHub
- 访问 [Railway](https://railway.app)
- 连接 GitHub 仓库
- 选择项目

#### 2. 配置环境变量
```env
NODE_ENV=production
JWT_SECRET=your-secret-key
PORT=3001
```

#### 3. 配置构建命令
```json
{
  "build": "npm run build",
  "start": "npm start"
}
```

### Heroku 部署

#### 1. 安装 Heroku CLI
```bash
# macOS
brew tap heroku/brew && brew install heroku

# Ubuntu
sudo snap install --classic heroku
```

#### 2. 部署应用
```bash
# 登录
heroku login

# 创建应用
heroku create skylink-cloud-drive

# 设置环境变量
heroku config:set NODE_ENV=production
heroku config:set JWT_SECRET=your-secret-key

# 部署
git push heroku main
```

### AWS EC2 部署

#### 1. 创建 EC2 实例
- 选择 Ubuntu 20.04 LTS
- 配置安全组（开放 80, 443, 22 端口）
- 创建密钥对

#### 2. 连接服务器
```bash
ssh -i your-key.pem ubuntu@your-ec2-ip
```

#### 3. 部署应用
按照传统服务器部署步骤进行。

## 🔧 部署后配置

### 1. 性能优化

**启用 Gzip 压缩:**
```nginx
gzip on;
gzip_vary on;
gzip_min_length 1024;
gzip_comp_level 6;
gzip_types text/plain text/css application/json application/javascript;
```

**配置缓存:**
```nginx
location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}
```

### 2. 安全配置

**设置安全头:**
```nginx
add_header X-Frame-Options "SAMEORIGIN" always;
add_header X-XSS-Protection "1; mode=block" always;
add_header X-Content-Type-Options "nosniff" always;
add_header Strict-Transport-Security "max-age=63072000" always;
```

**配置防火墙:**
```bash
# Ubuntu UFW
sudo ufw enable
sudo ufw allow ssh
sudo ufw allow 'Nginx Full'
```

### 3. 监控和日志

**PM2 监控:**
```bash
# 安装 PM2 监控
pm2 install pm2-logrotate

# 查看监控
pm2 monit
```

**Nginx 日志:**
```bash
# 查看访问日志
sudo tail -f /var/log/nginx/access.log

# 查看错误日志
sudo tail -f /var/log/nginx/error.log
```

### 4. 备份策略

**数据库备份:**
```bash
#!/bin/bash
# backup.sh
DATE=$(date +%Y%m%d_%H%M%S)
cp /var/www/skylink/data/cloudrive.db /var/backups/skylink_$DATE.db

# 保留最近 7 天的备份
find /var/backups -name "skylink_*.db" -mtime +7 -delete
```

**设置定时备份:**
```bash
# 添加到 crontab
0 2 * * * /path/to/backup.sh
```

## 🚨 故障排除

### 常见问题

1. **端口被占用**
```bash
# 查看端口占用
sudo netstat -tlnp | grep :3001

# 杀死进程
sudo kill -9 PID
```

2. **权限问题**
```bash
# 修复文件权限
sudo chown -R $USER:$USER /var/www/skylink
sudo chmod -R 755 /var/www/skylink
```

3. **数据库连接失败**
```bash
# 检查数据库文件
ls -la data/cloudrive.db

# 重新初始化
npm run db:init
```

4. **内存不足**
```bash
# 添加交换空间
sudo fallocate -l 1G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
```

### 日志分析

**应用日志:**
```bash
# PM2 日志
pm2 logs skylink-api

# 实时日志
pm2 logs skylink-api --lines 100 -f
```

**系统资源:**
```bash
# 查看系统资源
htop

# 查看磁盘使用
df -h

# 查看内存使用
free -h
```

## 📈 性能优化建议

1. **使用 CDN** 加速静态资源
2. **启用 HTTP/2** 提升传输效率
3. **配置负载均衡** 处理高并发
4. **使用 Redis** 缓存会话数据
5. **优化数据库** 添加索引和查询优化

---

如有部署问题，请查看 [故障排除文档](https://github.com/your-username/skylink-cloud-drive/wiki/Troubleshooting) 或提交 [Issue](https://github.com/your-username/skylink-cloud-drive/issues)。