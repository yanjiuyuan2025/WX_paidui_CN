// 用户路由
const express = require('express');
const 路由器 = express.Router();
const 用户控制器 = require('../控制器/用户控制器');

// 微信授权登录
路由器.get('/wechat-auth', 用户控制器.微信授权登录);

// 审核员登录
路由器.post('/auditor-login', 用户控制器.审核员登录);

// 获取用户信息
路由器.get('/info', 用户控制器.获取用户信息);

// 更新提醒设置
路由器.post('/reminder-setting', 用户控制器.更新提醒设置);

module.exports = 路由器;