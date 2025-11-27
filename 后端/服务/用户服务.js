// 用户服务
const 飞书服务 = require('./飞书服务');
const 微信服务 = require('./微信服务');
const dotenv = require('dotenv');

// 加载环境变量
dotenv.config();

// 微信授权
const 微信授权 = async (参数) => {
    try {
        const { code } = 参数;
        
        // 参数验证
        if (!code) {
            throw new Error('授权码code不能为空');
        }
        
        console.log('开始微信授权流程，code:', code);
        
        // 1. 根据code获取微信OpenID和access_token
        const 微信授权响应 = await 微信服务.根据授权码获取访问令牌(code);
        
        if (!微信授权响应 || !微信授权响应.openid) {
            throw new Error('获取微信授权信息失败，缺少openid');
        }
        
        const { openid, access_token } = 微信授权响应;
        
        console.log('获取微信授权成功，openid:', openid);
        
        // 2. 根据access_token和openid获取用户信息
        const 用户信息 = await 微信服务.获取用户基本信息(access_token, openid);
        
        if (!用户信息 || !用户信息.nickname) {
            throw new Error('获取微信用户信息失败');
        }
        
        const { nickname, headimgurl, sex, province, city, country } = 用户信息;
        
        console.log('获取微信用户信息成功，用户昵称:', nickname);
        
        // 3. 查询用户是否已存在
        const 查询条件 = {
            '微信OpenID': {
                'eq': openid
            }
        };
        
        const 现有用户 = await 飞书服务.查询单条记录('用户', 查询条件);
        
        let 用户记录;
        
        if (现有用户) {
            // 用户已存在，更新用户信息
            console.log('用户已存在，更新用户信息');
            用户记录 = await 飞书服务.更新总表数据(现有用户.record_id, {
                '昵称': nickname,
                '头像': headimgurl || '',
                '性别': sex || 0,
                '省份': province || '',
                '城市': city || '',
                '国家': country || '',
                '更新时间': new Date().toISOString()
            });
        } else {
            // 用户不存在，创建新用户
            console.log('用户不存在，创建新用户');
            用户记录 = await 飞书服务.写入总表数据({
                '类型': '用户',
                '微信OpenID': openid,
                '昵称': nickname,
                '头像': headimgurl || '',
                '性别': sex || 0,
                '省份': province || '',
                '城市': city || '',
                '国家': country || '',
                '校区': '', // 默认为空，用户后续选择
                '提醒设置': 3, // 默认提醒设置
                '创建时间': new Date().toISOString(),
                '更新时间': new Date().toISOString()
            });
        }
        
        // 4. 发送飞书群机器人通知
        try {
            await 飞书服务.发送机器人通知({
                标题: '新用户登录',
                内容: `用户：${nickname}\nOpenID：${openid}\n登录时间：${new Date().toLocaleString()}`
            });
            console.log('飞书群机器人通知发送成功');
        } catch (通知错误) {
            // 通知失败不影响主要流程，只记录日志
            console.error('发送飞书群机器人通知失败：', 通知错误);
        }
        
        // 5. 生成用户会话token（简单实现，实际应使用JWT等安全机制）
        const token = Buffer.from(`${openid}:${new Date().getTime()}`).toString('base64');
        
        console.log('微信授权流程完成，用户登录成功');
        
        return {
            状态: '成功',
            数据: {
                openid: openid,
                nickname: nickname,
                headimgurl: headimgurl || '',
                token: token,
                用户记录: 用户记录.记录
            }
        };
    } catch (错误) {
        console.error('微信授权错误：', 错误);
        // 包装错误信息，使其更友好
        throw new Error(`微信授权失败：${错误.message || '未知错误'}`);
    }
};

// 审核员登录
const 审核员登录 = async (参数) => {
    try {
        const { 用户名, 密码 } = 参数;
        
        // 1. 查询审核员信息
        const 查询条件 = {
            '用户名': {
                'eq': 用户名
            }
        };
        
        const 审核员 = await 飞书服务.查询单条记录('审核员', 查询条件);
        
        if (!审核员) {
            throw new Error('审核员不存在');
        }
        
        // 2. 验证密码
        // 注意：这里应该使用密码加密比较，暂时使用明文比较
        if (审核员.fields.密码 !== 密码) {
            throw new Error('密码错误');
        }
        
        // 3. 发送飞书群机器人通知
        await 飞书服务.发送机器人通知({
            标题: '审核员登录',
            内容: `审核员：${用户名}\n登录时间：${new Date().toLocaleString()}\n校区：${审核员.fields.校区}`
        });
        
        return {
            状态: '成功',
            数据: {
                用户名: 用户名,
                校区: 审核员.fields.校区,
                审核员记录: 审核员
            }
        };
    } catch (错误) {
        console.error('审核员登录错误：', 错误);
        throw 错误;
    }
};

// 获取用户信息
const 获取用户信息 = async (参数) => {
    try {
        const { openid } = 参数;
        
        // 查询用户信息
        const 查询条件 = {
            '微信OpenID': {
                'eq': openid
            }
        };
        
        const 用户 = await 飞书服务.查询单条记录('用户', 查询条件);
        
        if (!用户) {
            throw new Error('用户不存在');
        }
        
        return {
            状态: '成功',
            数据: {
                openid: 用户.fields.微信OpenID,
                nickname: 用户.fields.昵称,
                headimgurl: 用户.fields.头像,
                校区: 用户.fields.校区,
                提醒设置: 用户.fields.提醒设置 || 3
            }
        };
    } catch (错误) {
        console.error('获取用户信息错误：', 错误);
        throw 错误;
    }
};

// 更新提醒设置
const 更新提醒设置 = async (参数) => {
    try {
        const { openid, 提醒设置 } = 参数;
        
        // 1. 查询用户是否已存在
        const 查询条件 = {
            '微信OpenID': {
                'eq': openid
            }
        };
        
        const 用户 = await 飞书服务.查询单条记录('用户', 查询条件);
        
        if (!用户) {
            throw new Error('用户不存在');
        }
        
        // 2. 更新用户的提醒设置
        await 飞书服务.更新总表数据(用户.record_id, {
            '提醒设置': 提醒设置,
            '更新时间': new Date().toISOString()
        });
        
        return {
            状态: '成功',
            数据: {
                提醒设置: 提醒设置
            }
        };
    } catch (错误) {
        console.error('更新提醒设置错误：', 错误);
        throw 错误;
    }
};

module.exports = {
    微信授权,
    审核员登录,
    获取用户信息,
    更新提醒设置
};