# 使用Node.js官方镜像作为基础镜像
FROM node:16.13-alpine

# 设置工作目录
WORKDIR /app

# 复制package.json和package-lock.json到工作目录
COPY package*.json ./

# 安装依赖
RUN npm install --production

# 复制应用代码到工作目录
COPY . .

# 暴露端口
EXPOSE 3000

# 启动应用
CMD ["node", "应用.js"]# 使用Node.js官方镜像作为基础镜像
FROM node:16.13-alpine

# 设置工作目录
WORKDIR /app

# 复制package.json和package-lock.json到工作目录
COPY package*.json ./

# 安装依赖
RUN npm install --production

# 复制应用代码到工作目录
COPY . .

# 暴露端口
EXPOSE 3000

# 启动应用
CMD ["node", "应用.js"]# 微信排队系统

基于微信公众号和飞书多维表格开发的智能排队管理系统。

## 功能特点

- ✅ 微信授权登录
- ✅ 实时排队状态更新
- ✅ 智能叫号通知
- ✅ 后台管理
- ✅ 飞书多维表格集成
- ✅ 多校区支持

## 技术栈

| 分类 | 技术 | 版本 |
|------|------|------|
| 前端 | Vue.js | 3.x |
| 前端组件库 | Element Plus | 2.x |
| 后端 | Express.js | 4.x |
| 数据库 | 飞书多维表格 | - |
| 微信集成 | 微信公众号API | - |
| 部署 | Vercel | - |

## 一键部署

### 1. 准备工作

- 一个GitHub账号
- 一个微信公众号（服务号或订阅号）
- 一个飞书账号

### 2. 部署到Vercel

#### 步骤1：Fork项目到你的GitHub

1. 访问项目GitHub仓库
2. 点击右上角的"Fork"按钮，将项目复制到你的GitHub账号

#### 步骤2：部署到Vercel

1. 访问 [Vercel官网](https://vercel.com/)
2. 点击"Sign Up"，使用GitHub账号登录
3. 登录后，点击"Add New Project"
4. 选择"Import Git Repository"
5. 选择你刚刚Fork的项目
6. 点击"Import"

#### 步骤3：配置环境变量

在部署页面，向下滚动找到"Environment Variables"部分，添加以下环境变量：

| 变量名 | 说明 | 值 |
|--------|------|------|
| WECHAT_APP_ID | 微信公众号AppID | 你的微信公众号AppID |
| WECHAT_APP_SECRET | 微信公众号AppSecret | 你的微信公众号AppSecret |
| WECHAT_TEMPLATE_ID | 微信模板消息ID | 你的微信模板消息ID（可选） |
| FEISHU_APP_ID | 飞书AppID | 你的飞书AppID |
| FEISHU_APP_SECRET | 飞书AppSecret | 你的飞书AppSecret |
| FEISHU_BASE_TOKEN | 飞书Base Token | 你的飞书Base Token |
| FEISHU_ROBOT_WEBHOOK | 飞书机器人Webhook | 你的飞书机器人Webhook（可选） |

#### 步骤4：开始部署

1. 点击"Deploy"按钮，开始部署
2. 等待部署完成（大约需要1-2分钟）
3. 部署完成后，你将获得一个Vercel提供的域名，如 `https://your-project.vercel.app`

### 3. 配置微信公众号

1. 登录微信公众号后台
2. 进入"开发" -> "基本配置"
3. 配置授权回调域名：
   - 将你的Vercel域名（如 `https://your-project.vercel.app`）添加到授权回调域名中
4. 配置IP白名单：
   - 由于Vercel使用动态IP，建议使用腾讯云开发或中间服务器转发
   - 详细解决方案请参考 `使用说明.md`

### 4. 配置飞书多维表格

1. 创建飞书多维表格，包含数据表`all_data`和配置表`config`
2. 详细的表结构设置请查看 `使用说明.md`

## 本地开发

### 1. 后端开发

```bash
# 进入后端目录
cd 后端

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

### 2. 前端开发

```bash
# 进入前端目录
cd 前端

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

## 项目结构

```
WX_paidui_CN/
├── 前端/              # 前端代码
│   ├── src/           # 源代码
│   ├── .env           # 环境变量
│   ├── package.json   # 依赖配置
│   └── vite.config.js    # Vite配置
├── 后端/              # 后端代码
│   ├── 控制器/        # 控制器
│   ├── 服务/          # 服务层
│   ├── 路由/          # 路由
│   ├── .env           # 环境变量
│   ├── package.json   # 依赖配置
│   └── 应用.js        # 入口文件
├── vercel.json        # Vercel部署配置
└── 使用说明.md        # 使用说明
```

## 使用说明

详细的使用说明请查看 `使用说明.md` 文件。

## 常见问题

### Q: 微信授权登录失败？
A: 请检查微信公众号AppID是否正确，授权回调域名是否配置正确。

### Q: 无法接收微信通知？
A: 请检查微信公众号IP白名单是否配置正确，或者使用腾讯云开发解决方案。

### Q: 排队号码不连续？
A: 请检查飞书多维表格中是否有重复的排队记录，或者尝试手动同步数据。

## 技术支持

如果在使用过程中遇到问题，欢迎提交Issue或联系技术支持。

## 许可证

MIT License