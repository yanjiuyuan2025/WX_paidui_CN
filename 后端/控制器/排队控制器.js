// 排队控制器
const 排队服务 = require('../服务/排队服务');

// 加入队列
const 加入队列 = async (req, res) => {
    try {
        const { openid, 校区, 服务类型 } = req.body;
        
        if (!openid || !校区 || !服务类型) {
            return res.status(400).json({ 状态: '失败', 消息: '缺少必要参数' });
        }
        
        const 结果 = await 排队服务.加入队列({ openid, 校区, 服务类型 });
        res.json(结果);
    } catch (错误) {
        res.status(500).json({ 状态: '失败', 消息: 错误.message });
    }
};

// 获取排队状态
const 获取排队状态 = async (req, res) => {
    try {
        const openid = req.headers['openid'] || req.query.openid;
        
        if (!openid) {
            return res.status(400).json({ 状态: '失败', 消息: '缺少openid参数' });
        }
        
        const 结果 = await 排队服务.获取排队状态({ openid });
        res.json(结果);
    } catch (错误) {
        res.status(500).json({ 状态: '失败', 消息: 错误.message });
    }
};

// 叫号
const 叫号 = async (req, res) => {
    try {
        const { 校区, 服务类型, 审核员 } = req.body;
        
        if (!校区 || !服务类型 || !审核员) {
            return res.status(400).json({ 状态: '失败', 消息: '缺少必要参数' });
        }
        
        const 结果 = await 排队服务.叫号({ 校区, 服务类型, 审核员 });
        res.json(结果);
    } catch (错误) {
        res.status(500).json({ 状态: '失败', 消息: 错误.message });
    }
};

// 完成办理
const 完成办理 = async (req, res) => {
    try {
        const { 记录编号, 审核员 } = req.body;
        
        if (!记录编号 || !审核员) {
            return res.status(400).json({ 状态: '失败', 消息: '缺少必要参数' });
        }
        
        const 结果 = await 排队服务.完成办理({ 记录编号, 审核员 });
        res.json(结果);
    } catch (错误) {
        res.status(500).json({ 状态: '失败', 消息: 错误.message });
    }
};

// 过号
const 过号 = async (req, res) => {
    try {
        const { 记录编号, 审核员 } = req.body;
        
        if (!记录编号 || !审核员) {
            return res.status(400).json({ 状态: '失败', 消息: '缺少必要参数' });
        }
        
        const 结果 = await 排队服务.过号({ 记录编号, 审核员 });
        res.json(结果);
    } catch (错误) {
        res.status(500).json({ 状态: '失败', 消息: 错误.message });
    }
};

// 退出排队
const 退出排队 = async (req, res) => {
    try {
        const openid = req.headers['openid'] || req.query.openid;
        
        if (!openid) {
            return res.status(400).json({ 状态: '失败', 消息: '缺少openid参数' });
        }
        
        const 结果 = await 排队服务.退出排队({ openid });
        res.json(结果);
    } catch (错误) {
        res.status(500).json({ 状态: '失败', 消息: 错误.message });
    }
};

// 重新排队
const 重新排队 = async (req, res) => {
    try {
        const { openid, 校区, 服务类型 } = req.body;
        
        if (!openid || !校区 || !服务类型) {
            return res.status(400).json({ 状态: '失败', 消息: '缺少必要参数' });
        }
        
        const 结果 = await 排队服务.重新排队({ openid, 校区, 服务类型 });
        res.json(结果);
    } catch (错误) {
        res.status(500).json({ 状态: '失败', 消息: 错误.message });
    }
};

// 获取队列列表
const 获取队列列表 = async (req, res) => {
    try {
        const { 校区, 服务类型, 页码, 每页条数 } = req.query;
        
        const 结果 = await 排队服务.获取队列列表({ 校区, 服务类型, 页码, 每页条数 });
        res.json(结果);
    } catch (错误) {
        res.status(500).json({ 状态: '失败', 消息: 错误.message });
    }
};

module.exports = {
    加入队列,
    获取排队状态,
    叫号,
    完成办理,
    过号,
    退出排队,
    重新排队,
    获取队列列表
};