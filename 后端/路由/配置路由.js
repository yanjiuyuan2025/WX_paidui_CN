// 配置路由
const express = require('express');
const 路由器 = express.Router();
const 配置控制器 = require('../控制器/配置控制器');

// 获取配置
路由器.get('/get', 配置控制器.获取配置);

// 手动同步
路由器.post('/sync', 配置控制器.手动同步);

module.exports = 路由器;