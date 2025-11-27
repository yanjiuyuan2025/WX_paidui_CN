// 微信服务
const axios = require('axios');
const dotenv = require('dotenv');

// 加载环境变量
dotenv.config();

// 微信API配置
const 微信配置 = {
    应用ID: process.env.WECHAT_APP_ID || '',
    应用密钥: process.env.WECHAT_APP_SECRET || '',
    基础URL: 'https://api.weixin.qq.com/cgi-bin',
    授权URL: 'https://api.weixin.qq.com/sns/oauth2',
    用户信息URL: 'https://api.weixin.qq.com/sns/userinfo',
    模板ID: process.env.WECHAT_TEMPLATE_ID || '',
    // 微信云开发配置
    云开发: {
        启用: process.env.WECHAT_CLOUD_ENABLED === 'true',
        环境ID: process.env.WECHAT_CLOUD_ENV_ID || '',
        云函数URL: process.env.WECHAT_CLOUD_FUNCTION_URL || ''
    }
};

// 全局缓存的访问令牌
let 访问令牌 = '';
let 令牌过期时间 = 0;

// 重试次数
const 重试次数 = 3;
// 重试间隔（毫秒）
const 重试间隔 = 1000;

// 获取微信访问令牌
const 获取访问令牌 = async (重试 = 0) => {
    // 检查令牌是否有效
    if (访问令牌 && Date.now() < 令牌过期时间) {
        return 访问令牌;
    }

    try {
        const 响应 = await axios.get(`${微信配置.基础URL}/token`, {
            params: {
                grant_type: 'client_credential',
                appid: 微信配置.应用ID,
                secret: 微信配置.应用密钥
            }
        });

        if (响应.data.access_token) {
            访问令牌 = 响应.data.access_token;
            // 设置令牌过期时间（提前10分钟过期）
            令牌过期时间 = Date.now() + (响应.data.expires_in - 600) * 1000;
            return 访问令牌;
        } else {
            throw new Error(`获取微信访问令牌失败：${响应.data.errmsg}`);
        }
    } catch (错误) {
        console.error('获取微信访问令牌错误：', 错误);
        
        // 重试逻辑
        if (重试 < 重试次数) {
            console.log(`将在${重试间隔}毫秒后重试，重试次数：${重试+1}/${重试次数}`);
            await new Promise(resolve => setTimeout(resolve, 重试间隔));
            return 获取访问令牌(重试 + 1);
        } else {
            throw 错误;
        }
    }
};

// 模板消息功能已移除，仅使用客服消息功能

// 发送客服消息
const 发送客服消息 = async (参数, 重试 = 0) => {
    try {
        const { openid, 内容 } = 参数;
        const 重试次数 = 3;
        const 重试间隔 = 2000;
        
        console.log(`准备发送客服消息给用户：${openid}`);
        
        // 参数验证
        if (!openid || !内容) {
            throw new Error('缺少必要参数：openid 或 内容');
        }
        
        // 检查是否启用微信云开发
        if (微信配置.云开发.启用) {
            console.log('使用微信云开发发送客服消息');
            
            // 调用微信云函数发送消息
            const 响应 = await axios.post(
                `${微信配置.云开发.云函数URL || `https://api.weixin.qq.com/tcb/invokecloudfunction?access_token=${await 获取访问令牌()}&env=${微信配置.云开发.环境ID}&name=sendWechatMessage`}`,
                {
                    openid: openid,
                    content: 内容
                }
            );
            
            // 处理云函数响应
            if (响应.data && 响应.data.success) {
                console.log(`云函数发送客服消息成功：${openid}`);
                return {
                    成功: true,
                    消息: '客服消息发送成功（云开发）',
                    data: 响应.data
                };
            } else {
                const 错误信息 = `云函数发送客服消息失败：${响应.data?.error || '未知错误'}`;
                console.error(错误信息);
                throw new Error(错误信息);
            }
        } else {
            // 使用传统微信API发送消息
            console.log('使用传统微信API发送客服消息');
            
            // 获取访问令牌
            const 访问令牌 = await 获取访问令牌();
            
            // 构建请求参数
            const 请求数据 = {
                touser: openid,
                msgtype: 'text',
                text: {
                    content: 内容
                }
            };
            
            // 发送请求
            const 响应 = await axios.post(
                `https://api.weixin.qq.com/cgi-bin/message/custom/send?access_token=${访问令牌}`,
                请求数据
            );
            
            if (响应.data.errcode === 0) {
                console.log(`客服消息发送成功：${openid}`);
                return {
                    成功: true,
                    消息: '客服消息发送成功',
                    data: 响应.data
                };
            } else {
                const 错误信息 = `发送客服消息失败：${响应.data.errmsg}（errcode: ${响应.data.errcode}）`;
                console.error(错误信息);
                throw new Error(错误信息);
            }
        }
    } catch (错误) {
        console.error('发送客服消息错误：', 错误);
        
        // 重试逻辑 - 只对特定错误进行重试
        const 可重试错误码 = ['42001', '40001', '40014', 'invalid ip'];
        const 错误消息 = 错误.message || '';
        const 需要重试 = 重试 < 重试次数 && 
                        (可重试错误码.some(code => 错误消息.includes(code)) || 
                         错误.name === 'TimeoutError' || 
                         错误.message.includes('timeout'));
        
        if (需要重试) {
            console.log(`将在${重试间隔}毫秒后重试，重试次数：${重试+1}/${重试次数}`);
            await new Promise(resolve => setTimeout(resolve, 重试间隔));
            return 发送客服消息(参数, 重试 + 1);
        } else {
            const { openid } = 参数 || {};
            console.error(`发送客服消息失败，已达到最大重试次数：${openid || '未知用户'}`);
            return {
                成功: false,
                消息: 错误.message,
                code: 'WECHAT_MESSAGE_SEND_FAILED',
                重试次数: 重试
            };
        }
    }
};





// 发送到号通知
const 发送到号通知 = async (参数) => {
    try {
        const { openid, 昵称, 排队号码, 服务类型, 校区, 审核员 } = 参数;
        
        console.log(`准备发送到号通知给用户：${openid}`);
        
        // 构建客服消息内容
        const 消息内容 = `🔔 到号通知 🔔

尊敬的${昵称}，您的号码已到！

📝 排队号码：${排队号码}
🏢 服务类型：${服务类型}
📍 校区：${校区}
👤 办理人员：${审核员}

请您尽快前往${校区}办理业务，感谢您的耐心等待！

💡 温馨提示：请提前准备好相关材料，以便快速办理。`;
        
        // 发送客服消息
        const 结果 = await 发送客服消息({
            openid: openid,
            内容: 消息内容
        });
        
        return 结果;
    } catch (错误) {
        console.error('发送到号通知错误：', 错误);
        return {
            成功: false,
            消息: 错误.message,
            code: 'NOTIFICATION_SEND_FAILED'
        };
    }
};

// 发送快到号提醒
const 发送快到号提醒 = async (参数) => {
    try {
        const { openid, 昵称, 排队号码, 服务类型, 校区, 前面人数 } = 参数;
        
        console.log(`准备发送快到号提醒给用户：${openid}`);
        
        // 计算预计等待时间
        const 预计等待时间 = 前面人数 * 5; // 假设每人5分钟
        
        // 构建客服消息内容
        const 消息内容 = `⏰ 快到号提醒 ⏰

尊敬的${昵称}，您前面还有${前面人数}人！

📝 排队号码：${排队号码}
🏢 服务类型：${服务类型}
📍 校区：${校区}
👥 前面等待：${前面人数}人
⌛ 预计时间：约${预计等待时间}分钟

请您做好准备，即将到号！

💡 温馨提示：请保持手机畅通，留意后续通知。`;
        
        // 发送客服消息
        const 结果 = await 发送客服消息({
            openid: openid,
            内容: 消息内容
        });
        
        return 结果;
    } catch (错误) {
        console.error('发送快到号提醒错误：', 错误);
        return {
            成功: false,
            消息: 错误.message,
            code: 'REMINDER_SEND_FAILED'
        };
    }
};

// 发送过号通知
const 发送过号通知 = async (参数) => {
    try {
        const { openid, 昵称, 排队号码, 服务类型, 校区 } = 参数;
        
        console.log(`准备发送过号通知给用户：${openid}`);
        
        // 构建客服消息内容
        const 消息内容 = `❌ 过号通知 ❌

尊敬的${昵称}，您的号码已过号！

📝 排队号码：${排队号码}
🏢 服务类型：${服务类型}
📍 校区：${校区}

很抱歉，您已错过叫号。如需办理业务，请重新排队。

🔄 重新排队：请点击下方链接或扫描二维码
https://your-domain.com/queue

💡 温馨提示：过号后需要重新排队，请留意叫号提醒。`;
        
        // 发送客服消息
        const 结果 = await 发送客服消息({
            openid: openid,
            内容: 消息内容
        });
        
        return 结果;
    } catch (错误) {
        console.error('发送过号通知错误：', 错误);
        return {
            成功: false,
            消息: 错误.message,
            code: 'MISSED_QUEUE_SEND_FAILED'
        };
    }
};

// 发送退出排队通知
const 发送退出排队通知 = async (参数) => {
    try {
        const { openid, 昵称, 排队号码, 服务类型, 校区 } = 参数;
        
        console.log(`准备发送退出排队通知给用户：${openid}`);
        
        // 构建客服消息内容
        const 消息内容 = `✅ 退出排队通知 ✅

尊敬的${昵称}，您已成功退出排队！

📝 排队号码：${排队号码}
🏢 服务类型：${服务类型}
📍 校区：${校区}

🔄 如有需要，请重新排队。

🙏 感谢您的使用！`;
        
        // 发送客服消息
        const 结果 = await 发送客服消息({
            openid: openid,
            内容: 消息内容
        });
        
        return 结果;
    } catch (错误) {
        console.error('发送退出排队通知错误：', 错误);
        return {
            成功: false,
            消息: 错误.message,
            code: 'EXIT_QUEUE_SEND_FAILED'
        };
    }
};

// 发送加入队列通知
const 发送加入队列通知 = async (参数) => {
    try {
        const { openid, 昵称, 排队号码, 服务类型, 校区, 前面人数 } = 参数;
        
        console.log(`准备发送加入队列通知给用户：${openid}`);
        
        // 计算预计等待时间
        const 预计等待时间 = 前面人数 * 5; // 假设每人5分钟
        
        // 构建客服消息内容
        const 消息内容 = `🎉 成功加入队列 🎉

尊敬的${昵称}，您已成功加入队列！

📝 排队号码：${排队号码}
🏢 服务类型：${服务类型}
📍 校区：${校区}
👥 前面等待：${前面人数}人
⌛ 预计时间：约${预计等待时间}分钟

⏰ 我们会在快到您时发送提醒，请保持手机畅通。

🙏 感谢您的使用！`;
        
        // 发送客服消息
        const 结果 = await 发送客服消息({
            openid: openid,
            内容: 消息内容
        });
        
        return 结果;
    } catch (错误) {
        console.error('发送加入队列通知错误：', 错误);
        return {
            成功: false,
            消息: 错误.message,
            code: 'JOIN_QUEUE_SEND_FAILED'
        };
    }
};

// 根据授权码获取访问令牌
const 根据授权码获取访问令牌 = async (code, 重试 = 0) => {
    try {
        const 响应 = await axios.get(`${微信配置.授权URL}/access_token`, {
            params: {
                appid: 微信配置.应用ID,
                secret: 微信配置.应用密钥,
                code: code,
                grant_type: 'authorization_code'
            }
        });
        
        if (响应.data.errcode) {
            throw new Error(`获取微信授权令牌失败：${响应.data.errmsg}`);
        }
        
        return 响应.data;
    } catch (错误) {
        console.error('根据授权码获取访问令牌错误：', 错误);
        
        // 重试逻辑
        if (重试 < 重试次数) {
            console.log(`将在${重试间隔}毫秒后重试，重试次数：${重试+1}/${重试次数}`);
            await new Promise(resolve => setTimeout(resolve, 重试间隔));
            return 根据授权码获取访问令牌(code, 重试 + 1);
        } else {
            throw 错误;
        }
    }
};

// 获取用户基本信息
const 获取用户基本信息 = async (access_token, openid, 重试 = 0) => {
    try {
        const 响应 = await axios.get(微信配置.用户信息URL, {
            params: {
                access_token: access_token,
                openid: openid,
                lang: 'zh_CN'
            }
        });
        
        if (响应.data.errcode) {
            throw new Error(`获取微信用户信息失败：${响应.data.errmsg}`);
        }
        
        return 响应.data;
    } catch (错误) {
        console.error('获取用户基本信息错误：', 错误);
        
        // 重试逻辑
        if (重试 < 重试次数) {
            console.log(`将在${重试间隔}毫秒后重试，重试次数：${重试+1}/${重试次数}`);
            await new Promise(resolve => setTimeout(resolve, 重试间隔));
            return 获取用户基本信息(access_token, openid, 重试 + 1);
        } else {
            throw 错误;
        }
    }
};

module.exports = {
    获取访问令牌,
    根据授权码获取访问令牌,
    获取用户基本信息,
    发送客服消息,
    发送到号通知,
    发送快到号提醒,
    发送过号通知,
    发送退出排队通知,
    发送加入队列通知
};