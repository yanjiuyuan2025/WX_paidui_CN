// 用户控制器
const 用户服务 = require('../服务/用户服务');

// 微信授权登录
const 微信授权登录 = async (req, res) => {
    try {
        const { code } = req.query;
        
        if (!code) {
            return res.status(400).json({
                状态: '失败',
                错误: '缺少授权码'
            });
        }
        
        console.log('接收到微信授权登录请求，处理code:', code);
        
        const 授权结果 = await 用户服务.微信授权({ code });
        
        // 将用户信息存入session
        req.session.user = 授权结果.数据;
        
        // 设置token到cookie（有效期7天）
        res.cookie('token', 授权结果.数据.token, {
            maxAge: 7 * 24 * 60 * 60 * 1000, // 7天
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production' // 生产环境使用HTTPS
        });
        
        // 记录登录日志
        console.log(`${授权结果.数据.nickname} 登录成功，用户ID: ${授权结果.数据.用户记录.record_id}`);
        
        // 返回标准化的响应格式
        return res.json({
            状态: '成功',
            data: {
                openid: 授权结果.数据.openid,
                nickname: 授权结果.数据.nickname,
                headimgurl: 授权结果.数据.headimgurl,
                token: 授权结果.数据.token,
                userInfo: 授权结果.数据.用户记录
            },
            message: '登录成功'
        });
    } catch (错误) {
        console.error('微信授权登录失败:', 错误);
        return res.status(500).json({
            状态: '失败',
            error: 错误.message || '微信授权登录失败',
            message: '微信授权登录失败'
        });
    }
};

// 审核员登录
const 审核员登录 = async (req, res) => {
    try {
        const { 用户名, 密码 } = req.body;
        
        if (!用户名 || !密码) {
            return res.status(400).json({ 状态: '失败', 消息: '缺少用户名或密码' });
        }
        
        const 结果 = await 用户服务.审核员登录({ 用户名, 密码 });
        res.json(结果);
    } catch (错误) {
        res.status(500).json({ 状态: '失败', 消息: 错误.message });
    }
};

// 获取用户信息
const 获取用户信息 = async (req, res) => {
    try {
        // 从请求头或查询参数中获取openid
        const openid = req.headers['openid'] || req.query.openid;
        
        if (!openid) {
            return res.status(400).json({ 状态: '失败', 消息: '缺少openid参数' });
        }
        
        const 结果 = await 用户服务.获取用户信息({ openid });
        res.json(结果);
    } catch (错误) {
        res.status(500).json({ 状态: '失败', 消息: 错误.message });
    }
};

// 更新提醒设置
const 更新提醒设置 = async (req, res) => {
    try {
        // 从请求头或查询参数中获取openid
        const openid = req.headers['openid'] || req.query.openid;
        const { 提醒设置 } = req.body;
        
        if (!openid) {
            return res.status(400).json({ 状态: '失败', 消息: '缺少openid参数' });
        }
        
        if (提醒设置 === undefined || 提醒设置 === null) {
            return res.status(400).json({ 状态: '失败', 消息: '缺少提醒设置参数' });
        }
        
        const 结果 = await 用户服务.更新提醒设置({ openid, 提醒设置 });
        res.json(结果);
    } catch (错误) {
        res.status(500).json({ 状态: '失败', 消息: 错误.message });
    }
};

module.exports = {
    微信授权登录,
    审核员登录,
    获取用户信息,
    更新提醒设置
};