// 排队路由
const express = require('express');
const 路由器 = express.Router();
const 排队控制器 = require('../控制器/排队控制器');

// 加入队列
路由器.post('/join', 排队控制器.加入队列);

// 获取排队状态
路由器.get('/status', 排队控制器.获取排队状态);

// 叫号
路由器.post('/next', 排队控制器.叫号);

// 完成办理
路由器.post('/complete', 排队控制器.完成办理);

// 过号
路由器.post('/skip', 排队控制器.过号);

// 退出排队
路由器.post('/exit', 排队控制器.退出排队);

// 重新排队
路由器.post('/rejoin', 排队控制器.重新排队);

// 获取队列列表
路由器.get('/list', 排队控制器.获取队列列表);

module.exports = 路由器;