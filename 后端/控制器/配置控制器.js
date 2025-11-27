// 配置控制器
const 配置服务 = require('../服务/配置服务');

// 获取配置
const 获取配置 = async (req, res) => {
    try {
        const 配置 = await 配置服务.获取配置();
        res.json({ 状态: '成功', 数据: 配置 });
    } catch (错误) {
        res.status(500).json({ 状态: '失败', 消息: 错误.message });
    }
};

// 手动同步
const 手动同步 = async (req, res) => {
    try {
        await 配置服务.手动同步();
        res.json({ 状态: '成功', 消息: '配置同步成功' });
    } catch (错误) {
        res.status(500).json({ 状态: '失败', 消息: 错误.message });
    }
};

module.exports = {
    获取配置,
    手动同步
};