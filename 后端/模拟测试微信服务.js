// 模拟测试微信服务功能
const 微信服务 = require('./服务/微信服务');

// 模拟axios.post，避免实际调用微信API
const axios = require('axios');
const 原始post = axios.post;

// 模拟成功响应
axios.post = jest.fn(() => Promise.resolve({
    data: { errcode: 0, msgid: 'mock_msgid_123' }
}));

// 测试数据
const 测试用户数据 = {
    openid: 'test_openid_12345',
    昵称: '测试用户',
    排队号码: 'A001',
    服务类型: '咨询',
    校区: '稽山校区',
    前面人数: 3,
    审核员: '张三'
};

// 测试各种通知功能
async function 模拟测试微信通知功能() {
    console.log('开始模拟测试微信通知功能...\n');
    
    try {
        // 测试发送加入队列通知
        console.log('1. 测试发送加入队列通知...');
        const 加入队列结果 = await 微信服务.发送加入队列通知(测试用户数据);
        console.log('加入队列通知结果:', 加入队列结果);
        console.log('---');
        
        // 测试发送快到号提醒
        console.log('2. 测试发送快到号提醒...');
        const 快到号结果 = await 微信服务.发送快到号提醒(测试用户数据);
        console.log('快到号提醒结果:', 快到号结果);
        console.log('---');
        
        // 测试发送到号通知
        console.log('3. 测试发送到号通知...');
        const 到号结果 = await 微信服务.发送到号通知(测试用户数据);
        console.log('到号通知结果:', 到号结果);
        console.log('---');
        
        // 测试发送过号通知
        console.log('4. 测试发送过号通知...');
        const 过号结果 = await 微信服务.发送过号通知(测试用户数据);
        console.log('过号通知结果:', 过号结果);
        console.log('---');
        
        // 测试发送退出排队通知
        console.log('5. 测试发送退出排队通知...');
        const 退出排队结果 = await 微信服务.发送退出排队通知(测试用户数据);
        console.log('退出排队通知结果:', 退出排队结果);
        console.log('---');
        
        console.log('所有通知功能模拟测试完成！');
        
    } catch (错误) {
        console.error('测试过程中发生错误:', 错误);
    } finally {
        // 恢复原始axios.post
        axios.post = 原始post;
    }
}

// 执行测试
模拟测试微信通知功能();