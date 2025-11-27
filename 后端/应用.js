// 引入依赖
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

// 加载环境变量
dotenv.config();

// 创建Express应用
const app = express();

// 配置中间件
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 引入路由
const 用户路由 = require('./路由/用户路由');
const 排队路由 = require('./路由/排队路由');
const 配置路由 = require('./路由/配置路由');

// 配置路由
app.use('/api/user', 用户路由);
app.use('/api/queue', 排队路由);
app.use('/api/config', 配置路由);

// 健康检查路由
app.get('/api/health', (req, res) => {
    res.json({ 状态: '正常', 时间: new Date().toLocaleString() });
});

// 根路由
app.get('/', (req, res) => {
    res.send('微信排队系统后端服务正在运行');
});

// 监听端口
const 端口 = process.env.PORT || 3000;
app.listen(端口, () => {
    console.log(`后端服务运行在 http://localhost:${端口}`);
});

module.exports = app;