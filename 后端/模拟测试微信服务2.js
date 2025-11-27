// 测试微信服务功能（使用模拟模式）
const fs = require('fs');
const path = require('path');

// 读取原始微信服务文件
const 微信服务路径 = path.join(__dirname, '服务', '微信服务.js');
const 原始文件内容 = fs.readFileSync(微信服务路径, 'utf8');

// 创建临时版本，替换获取访问令牌函数
const 临时文件内容 = 原始文件内容.replace(
    '// 获取访问令牌',
    '// 获取访问令牌（模拟版本）'
).replace(
    'const 响应 = await axios.get(`${微信配置.令牌URL}?grant_type=client_credential&appid=${微信配置.应用ID}&secret=${微信配置.应用密钥}`);',
    'const 响应 = { data: { access_token: "mock_access_token", expires_in: 7200 } };'
);

// 写入临时文件
const 临时文件路径 = path.join(__dirname, '服务', '微信服务_临时.js');
fs.writeFileSync(临时文件路径, 临时文件内容);

// 导入临时版本的微信服务
const 微信服务 = require('./服务/微信服务_临时');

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
async function 测试微信通知功能() {
    console.log('开始测试微信通知功能（模拟模式）...\n');
    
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
        
        console.log('所有通知功能测试完成！');
        
    } catch (错误) {
        console.error('测试过程中发生错误:', 错误);
    } finally {
        // 删除临时文件
        try {
            fs.unlinkSync(临时文件路径);
            console.log('临时文件已删除');
        } catch (删除错误) {
            console.error('删除临时文件失败:', 删除错误);
        }
    }
}

// 执行测试
测试微信通知功能();