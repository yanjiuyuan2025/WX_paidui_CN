// 飞书服务
const axios = require('axios');
const dotenv = require('dotenv');

// 加载环境变量
dotenv.config();

// 飞书API配置
const 飞书配置 = {
    应用ID: process.env.FEISHU_APP_ID || '',
    应用密钥: process.env.FEISHU_APP_SECRET || '',
    基础URL: 'https://open.feishu.cn/open-apis',
    总表名称: process.env.FEISHU_ALL_DATA_TABLE || 'all_data',
    配置表名称: process.env.FEISHU_CONFIG_TABLE || 'config',
    总表ID: 'tblxZahQW0i6ai63',
    配置表ID: 'tblKHdCctcBbRkFX',
    机器人URL: process.env.FEISHU_ROBOT_URL || '',
    // 多维表格应用的App Token，不是飞书开发者平台的应用ID
    多维表格应用Token: process.env.FEISHU_BASE_TOKEN || ''
};

// 全局缓存的访问令牌
let 访问令牌 = '';
let 令牌过期时间 = 0;

// 重试次数
const 重试次数 = 3;
// 重试间隔（毫秒）
const 重试间隔 = 1000;

// 获取访问令牌
const 获取访问令牌 = async (重试 = 0) => {
    // 检查令牌是否有效
    if (访问令牌 && Date.now() < 令牌过期时间) {
        return 访问令牌;
    }

    // 检查必要的配置是否存在
    if (!飞书配置.应用ID || 飞书配置.应用ID === 'your_feishu_app_id') {
        throw new Error('飞书应用ID未配置或使用默认值，请检查.env文件中的FEISHU_APP_ID配置');
    }
    
    if (!飞书配置.应用密钥 || 飞书配置.应用密钥 === 'your_feishu_app_secret') {
        throw new Error('飞书应用密钥未配置或使用默认值，请检查.env文件中的FEISHU_APP_SECRET配置');
    }

    try {
        const 响应 = await axios.post(`${飞书配置.基础URL}/auth/v3/tenant_access_token/internal`, {
            app_id: 飞书配置.应用ID,
            app_secret: 飞书配置.应用密钥
        });

        if (响应.data.code === 0) {
            访问令牌 = 响应.data.tenant_access_token;
            // 设置令牌过期时间（提前10分钟过期）
            令牌过期时间 = Date.now() + (响应.data.expire - 600) * 1000;
            return 访问令牌;
        } else {
            throw new Error(`获取飞书访问令牌失败：${响应.data.msg}，错误码：${响应.data.code}`);
        }
    } catch (错误) {
        console.error('获取飞书访问令牌错误：', 错误);
        
        // 重试逻辑 - 只有网络错误或服务器错误才重试，配置错误不重试
        if (重试 < 重试次数 && !错误.message.includes('未配置') && !错误.message.includes('默认值')) {
            console.log(`将在${重试间隔}毫秒后重试，重试次数：${重试+1}/${重试次数}`);
            await new Promise(resolve => setTimeout(resolve, 重试间隔));
            return 获取访问令牌(重试 + 1);
        } else {
            throw 错误;
        }
    }
};

// 发送飞书API请求
const 发送请求 = async (url, 方法 = 'GET', 数据 = {}, 重试 = 0) => {
    const 令牌 = await 获取访问令牌();
    
    try {
        const 响应 = await axios({
            url: `${飞书配置.基础URL}${url}`,
            method: 方法,
            headers: {
                'Authorization': `Bearer ${令牌}`,
                'Content-Type': 'application/json; charset=utf-8'
            },
            data: 方法 === 'GET' ? undefined : 数据,
            params: 方法 === 'GET' ? 数据 : undefined
        });

        if (响应.data.code === 0) {
            return 响应.data.data;
        } else {
            throw new Error(`飞书API请求失败：${响应.data.msg}`);
        }
    } catch (错误) {
        console.error('飞书API请求错误：', 错误);
        
        // 重试逻辑
        if (重试 < 重试次数) {
            console.log(`将在${重试间隔}毫秒后重试，重试次数：${重试+1}/${重试次数}`);
            await new Promise(resolve => setTimeout(resolve, 重试间隔));
            return 发送请求(url, 方法, 数据, 重试 + 1);
        } else {
            throw 错误;
        }
    }
};

// 读取配置表数据
const 读取配置表 = async (重试 = 0) => {
    try {
        // 检查必要的配置是否存在
        if (!process.env.FEISHU_APP_ID || process.env.FEISHU_APP_ID === 'your_feishu_app_id') {
            throw new Error('飞书应用ID未配置或使用默认值，请检查.env文件中的FEISHU_APP_ID配置');
        }
        
        if (!process.env.FEISHU_APP_SECRET || process.env.FEISHU_APP_SECRET === 'your_feishu_app_secret') {
            throw new Error('飞书应用密钥未配置或使用默认值，请检查.env文件中的FEISHU_APP_SECRET配置');
        }
        
        if (!飞书配置.多维表格应用Token) {
            console.log('缺少FEISHU_BASE_TOKEN配置，使用默认配置');
            // 返回默认配置，确保服务能够正常启动
            return {
                服务类型: ['报销', '咨询', '办理业务'],
                校区列表: ['稽山校区', '镜湖校区', '测试校区'],
                飞书机器人URL: 飞书配置.机器人URL,
                每日统计报告开关: false
            };
        }
        
        console.log('开始调用飞书API获取配置数据...');
        
        // 使用配置表ID调用飞书API
        const 表格ID = 飞书配置.配置表ID;
        
        // 调用飞书多维表格API读取配置表数据
        // 注意：使用多维表格应用Token作为app_token，这是之前项目成功的关键
        const 响应 = await 发送请求(`/bitable/v1/apps/${飞书配置.多维表格应用Token}/tables/${表格ID}/records`, 'GET');
        
        // 处理配置数据
        const 配置数据 = {
            服务类型: ['报销', '咨询', '办理业务'],
            校区列表: ['稽山校区', '镜湖校区', '测试校区'],
            飞书机器人URL: 飞书配置.机器人URL,
            每日统计报告开关: false
        };
        
        // 如果从飞书获取到数据，更新配置
        if (响应.records && 响应.records.length > 0) {
            响应.records.forEach(记录 => {
                const 字段 = 记录.fields;
                const 配置项 = 字段['配置项'];
                let 值 = 字段['值'];
                
                // 根据配置项类型转换值
                if (配置项 === '服务类型' || 配置项 === '校区列表') {
                    值 = 值.split(',').map(item => item.trim());
                } else if (配置项 === '每日统计报告开关') {
                    值 = 值 === 'true' || 值 === true;
                }
                
                配置数据[配置项] = 值;
            });
        }
        
        console.log('飞书配置数据获取成功:', 配置数据);
        return 配置数据;
    } catch (错误) {
        console.error('读取配置表错误：', 错误);
        
        // 重试逻辑 - 只有网络错误或服务器错误才重试，配置错误不重试
        if (重试 < 重试次数 && !错误.message.includes('未配置') && !错误.message.includes('默认值')) {
            console.log(`将在${重试间隔}毫秒后重试，重试次数：${重试+1}/${重试次数}`);
            await new Promise(resolve => setTimeout(resolve, 重试间隔));
            return 读取配置表(重试 + 1);
        } else {
            // 返回默认配置，确保服务能够正常启动
            console.log('使用默认配置数据');
            return {
                服务类型: ['报销', '咨询', '办理业务'],
                校区列表: ['稽山校区', '镜湖校区', '测试校区'],
                飞书机器人URL: 飞书配置.机器人URL,
                每日统计报告开关: false
            };
        }
    }
};

// 读取总表数据
const 读取总表数据 = async (查询条件 = {}, 重试 = 0) => {
    try {
        // 检查多维表格应用Token是否配置
        if (!飞书配置.多维表格应用Token) {
            console.log('缺少FEISHU_BASE_TOKEN配置，返回空记录');
            return [];
        }
        
        // 构建查询参数 - 暂时不使用filter参数，先获取所有记录
        const 查询参数 = {
            user_field_names: true // 使用用户字段名（中文）进行读写，避免字段ID映射混乱
        };
        
        // 使用总表ID作为默认表格ID
        const 表格ID = 飞书配置.总表ID;
        
        // 调用飞书多维表格API读取总表数据
        // 注意：使用多维表格应用Token作为app_token，这是之前项目成功的关键
        const 响应 = await 发送请求(`/bitable/v1/apps/${飞书配置.多维表格应用Token}/tables/${表格ID}/records`, 'GET', 查询参数);
        
        // 获取所有记录
        let 所有记录 = 响应.records;
        
        // 如果有查询条件，在本地进行筛选
        if (Object.keys(查询条件).length > 0) {
            所有记录 = 所有记录.filter(记录 => {
                const 字段 = 记录.fields;
                // 检查所有查询条件是否都匹配
                return Object.keys(查询条件).every(条件字段 => {
                    const 条件值 = 查询条件[条件字段];
                    // 目前只支持eq操作符
                    if (条件值 && 条件值.eq !== undefined) {
                        return 字段[条件字段] === 条件值.eq;
                    }
                    return true;
                });
            });
        }
        
        // 返回筛选后的记录数据
        return 所有记录;
    } catch (错误) {
        console.error('读取总表数据错误：', 错误);
        
        // 重试逻辑 - 只有网络错误或服务器错误才重试，配置错误不重试
        if (重试 < 重试次数 && !错误.message.includes('未配置') && !错误.message.includes('默认值')) {
            console.log(`将在${重试间隔}毫秒后重试，重试次数：${重试+1}/${重试次数}`);
            await new Promise(resolve => setTimeout(resolve, 重试间隔));
            return 读取总表数据(查询条件, 重试 + 1);
        } else {
            // 如果是配置错误或API调用错误，返回空数组，确保服务能够继续运行
            return [];
        }
    }
};

// 写入总表数据
const 写入总表数据 = async (数据, 重试 = 0) => {
    try {
        // 检查多维表格应用Token是否配置
        if (!飞书配置.多维表格应用Token) {
            console.log('缺少FEISHU_BASE_TOKEN配置，无法写入数据');
            throw new Error('缺少FEISHU_BASE_TOKEN配置');
        }
        
        // 构建请求数据
        const 请求数据 = {
            records: [{
                fields: 数据
            }]
        };
        
        // 使用总表ID作为默认表格ID
        const 表格ID = 飞书配置.总表ID;
        
        // 调用飞书多维表格API写入总表数据
        // 注意：使用多维表格应用Token作为app_token，这是之前项目成功的关键
        const 响应 = await 发送请求(`/bitable/v1/apps/${飞书配置.多维表格应用Token}/tables/${表格ID}/records`, 'POST', 请求数据);
        
        // 返回写入结果
        return {
            成功: true,
            记录: 响应.records[0] // 兼容创建与查询响应结构差异
        };
    } catch (错误) {
        console.error('写入总表数据错误：', 错误);
        
        // 重试逻辑 - 只有网络错误或服务器错误才重试，配置错误不重试
        if (重试 < 重试次数 && !错误.message.includes('未配置') && !错误.message.includes('默认值')) {
            console.log(`将在${重试间隔}毫秒后重试，重试次数：${重试+1}/${重试次数}`);
            await new Promise(resolve => setTimeout(resolve, 重试间隔));
            return 写入总表数据(数据, 重试 + 1);
        } else {
            throw 错误;
        }
    }
};

// 更新总表数据
const 更新总表数据 = async (系统记录ID, 数据, 重试 = 0) => {
    try {
        // 检查多维表格应用Token是否配置
        if (!飞书配置.多维表格应用Token) {
            console.log('缺少FEISHU_BASE_TOKEN配置，无法更新数据');
            throw new Error('缺少FEISHU_BASE_TOKEN配置');
        }
        
        // 构建请求数据
        const 请求数据 = {
            fields: 数据
        };
        
        // 使用总表ID作为默认表格ID
        const 表格ID = 飞书配置.总表ID;
        
        // 调用飞书多维表格API更新总表数据
        // 注意：更新或删除记录时，必须使用系统记录ID，而不是记录编号
        // 注意：使用多维表格应用Token作为app_token，这是之前项目成功的关键
        const 响应 = await 发送请求(`/bitable/v1/apps/${飞书配置.多维表格应用Token}/tables/${表格ID}/records/${系统记录ID}`, 'PUT', 请求数据);
        
        // 返回更新结果
        return {
            成功: true,
            记录: 响应.record // 兼容创建与查询响应结构差异
        };
    } catch (错误) {
        console.error('更新总表数据错误：', 错误);
        
        // 重试逻辑 - 只有网络错误或服务器错误才重试，配置错误不重试
        if (重试 < 重试次数 && !错误.message.includes('未配置') && !错误.message.includes('默认值')) {
            console.log(`将在${重试间隔}毫秒后重试，重试次数：${重试+1}/${重试次数}`);
            await new Promise(resolve => setTimeout(resolve, 重试间隔));
            return 更新总表数据(系统记录ID, 数据, 重试 + 1);
        } else {
            throw 错误;
        }
    }
};

// 发送飞书群机器人通知
const 发送机器人通知 = async (参数, 重试 = 0) => {
    try {
        // 增强参数验证
        if (!参数 || typeof 参数 !== 'object') {
            return {
                成功: false,
                消息: '参数无效，请提供有效的通知参数',
                code: 'INVALID_PARAMETERS'
            };
        }
        
        // 检查机器人URL是否配置
        if (!飞书配置.机器人URL) {
            console.warn('飞书机器人URL未配置，跳过发送通知');
            return {
                成功: false,
                消息: '飞书机器人URL未配置',
                code: 'ROBOT_URL_NOT_CONFIGURED'
            };
        }
        
        // 解析参数，添加默认值和类型检查
        let {
            类型 = 'text',
            标题 = '',
            内容 = '',
            富文本,
            卡片,
            atUserIds = [],
            atAll = false,
            模板类型 = 'default',
            自定义数据 = {}
        } = 参数;
        
        // 参数类型检查
        if (typeof 类型 !== 'string') {
            return {
                成功: false,
                消息: '类型参数必须是字符串',
                code: 'INVALID_TYPE_PARAM'
            };
        }
        
        // 记录发送通知的日志
        console.log(`准备发送飞书机器人通知，类型：${类型}，重试次数：${重试}/${重试次数}`);
        
        // 构建通知数据
        let 通知数据 = {};
        
        switch (类型) {
            case 'text':
                // 文本消息
                let 文本内容 = '';
                if (标题) {
                    文本内容 += `**${标题}**\n`;
                }
                if (内容) {
                    文本内容 += 内容;
                }
                
                // 添加@用户
                if (atAll) {
                    文本内容 += '\n@所有人';
                } else if (Array.isArray(atUserIds) && atUserIds.length > 0) {
                    atUserIds.forEach(userId => {
                        if (userId && typeof userId === 'string') {
                            文本内容 += `\n<at user_id="${userId}"></at>`;
                        }
                    });
                }
                
                通知数据 = {
                    msg_type: 'text',
                    content: {
                        text: 文本内容
                    }
                };
                break;
                
            case 'post':
                // 富文本消息
                // 验证富文本格式
                const 有效富文本 = Array.isArray(富文本) && 富文本.length > 0 ? 富文本 : [[{
                    tag: 'text',
                    text: 内容 || ''
                }]];
                
                通知数据 = {
                    msg_type: 'post',
                    content: {
                        post: {
                            zh_cn: {
                                title: 标题 || '',
                                content: 有效富文本
                            }
                        }
                    }
                };
                break;
                
            case 'interactive':
                // 卡片消息
                // 根据模板类型生成不同的卡片
                let 生成的卡片 = 卡片;
                
                if (!卡片) {
                    // 根据模板类型生成默认卡片
                    生成的卡片 = await 生成卡片模板({ 模板类型, 标题, 内容, 自定义数据 });
                }
                
                通知数据 = {
                    msg_type: 'interactive',
                    card: 生成的卡片
                };
                break;
                
            case 'markdown':
                // 新增：Markdown消息支持
                let markdown内容 = '';
                if (标题) {
                    markdown内容 += `# ${标题}\n\n`;
                }
                if (内容) {
                    markdown内容 += 内容;
                }
                
                // 添加@用户（Markdown格式）
                if (atAll) {
                    markdown内容 += '\n\n<at user_id="all">@所有人</at>';
                } else if (Array.isArray(atUserIds) && atUserIds.length > 0) {
                    atUserIds.forEach(userId => {
                        if (userId && typeof userId === 'string') {
                            markdown内容 += `\n\n<at user_id="${userId}"></at>`;
                        }
                    });
                }
                
                通知数据 = {
                    msg_type: 'markdown',
                    content: {
                        markdown: markdown内容
                    }
                };
                break;
                
            default:
                throw new Error(`不支持的消息类型：${类型}`);
        }
        
        // 设置超时时间
        const 超时时间 = 10000; // 10秒超时
        
        // 发送通知
        const 响应 = await axios.post(飞书配置.机器人URL, 通知数据, {
            headers: {
                'Content-Type': 'application/json; charset=utf-8'
            },
            timeout: 超时时间
        });
        
        // 检查响应
        if (响应.status === 200 && 响应.data.code === 0) {
            console.log('飞书机器人通知发送成功');
            return {
                成功: true,
                消息: '通知发送成功',
                响应数据: 响应.data
            };
        } else {
            // 详细错误信息
            const 错误信息 = 响应.data.msg || '未知错误';
            const 错误码 = 响应.data.code || 'UNKNOWN_ERROR';
            console.warn(`飞书机器人通知发送失败，错误码：${错误码}，错误信息：${错误信息}`);
            throw new Error(`飞书机器人通知发送失败：${错误信息}（错误码：${错误码}）`);
        }
    } catch (错误) {
        console.error('发送飞书机器人通知错误：', 错误);
        
        // 详细记录错误信息
        const 错误详情 = {
            message: 错误.message,
            stack: 错误.stack,
            retryCount: 重试
        };
        console.error('错误详情:', JSON.stringify(错误详情));
        
        // 智能重试逻辑
        // 只对网络错误或特定错误码进行重试
        const shouldRetry = retry < 重试次数 && 
                           (!错误.message.includes('错误码：') || 
                           ['500', '502', '503', '504'].includes(错误.message.match(/错误码：(\d+)/)?.[1]));
        
        if (shouldRetry) {
            // 指数退避重试
            const 延迟时间 = 重试间隔 * Math.pow(2, 重试);
            console.log(`将在${延迟时间}毫秒后重试，重试次数：${重试+1}/${重试次数}`);
            await new Promise(resolve => setTimeout(resolve, 延迟时间));
            return 发送机器人通知(参数, 重试 + 1);
        } else {
            // 生成标准错误响应
            const 错误代码 = 错误.message.includes('未配置') ? 'CONFIG_ERROR' : 
                            错误.message.includes('参数') ? 'PARAMETER_ERROR' : 'SEND_ERROR';
            
            return {
                成功: false,
                消息: 错误.message,
                code: 错误代码,
                重试次数: 重试
            };
        }
    }
};

// 生成卡片模板
const 生成卡片模板 = async ({ 模板类型 = 'default', 标题 = '', 内容 = '', 自定义数据 = {} }) => {
    // 根据模板类型生成不同风格的卡片
    const 卡片配置 = {
        wide_screen_mode: true
    };
    
    // 基础头部配置
    const 头部配置 = {
        title: {
            tag: 'plain_text',
            content: 标题 || '系统通知'
        },
        template: 'default' // 默认颜色
    };
    
    // 根据模板类型设置不同的头部颜色
    switch (模板类型) {
        case 'success':
            头部配置.template = 'green';
            break;
        case 'warning':
            头部配置.template = 'orange';
            break;
        case 'error':
            头部配置.template = 'red';
            break;
        case 'info':
            头部配置.template = 'blue';
            break;
        default:
            头部配置.template = 'default';
    }
    
    // 构建基础元素
    const 基础元素 = [{
        tag: 'div',
        text: {
            tag: 'plain_text',
            content: 内容 || '暂无内容'
        }
    }];
    
    // 如果有自定义数据，添加到卡片中
    if (Object.keys(自定义数据).length > 0) {
        const 数据元素 = {
            tag: 'div',
            fields: Object.entries(自定义数据).map(([key, value]) => ({
                is_short: true,
                text: {
                    tag: 'lark_md',
                    content: `**${key}**: ${String(value)}`
                }
            }))
        };
        基础元素.push(数据元素);
    }
    
    // 添加时间戳
    const 当前时间 = new Date().toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
    
    基础元素.push({
        tag: 'div',
        text: {
            tag: 'plain_text',
            content: `发送时间：${当前时间}`,
            lines: 1
        }
    });
    
    // 返回完整卡片配置
    return {
        config: 卡片配置,
        header: 头部配置,
        elements: 基础元素
    };
};

// 发送排队相关通知（快捷函数）
const 发送排队通知 = async ({ 事件类型, 用户信息, 排队信息, 自定义数据 = {} }) => {
    try {
        // 构建消息标题和内容
        let 标题 = '', 内容 = '';
        let 模板类型 = 'info';
        
        switch (事件类型) {
            case '新用户排队':
                标题 = '新用户排队提醒';
                内容 = `${用户信息.昵称 || '用户'} 已加入排队！`;
                模板类型 = 'success';
                break;
            case '用户到号':
                标题 = '用户到号通知';
                内容 = `${用户信息.昵称 || '用户'} 已到号，请及时处理！`;
                模板类型 = 'warning';
                break;
            case '用户过号':
                标题 = '用户过号通知';
                内容 = `${用户信息.昵称 || '用户'} 已过号，请处理！`;
                模板类型 = 'error';
                break;
            case '用户退出':
                标题 = '用户退出排队';
                内容 = `${用户信息.昵称 || '用户'} 已退出排队。`;
                模板类型 = 'info';
                break;
            default:
                标题 = '排队系统通知';
                内容 = '有新的排队事件发生';
        }
        
        // 构建完整的自定义数据
        const 完整数据 = {
            '用户昵称': 用户信息.昵称 || '未知',
            '排队号码': 排队信息.排队号码 || '未知',
            '服务类型': 排队信息.服务类型 || '未知',
            '校区': 排队信息.校区 || '未知',
            ...自定义数据
        };
        
        // 发送通知
        return await 发送机器人通知({
            类型: 'interactive',
            标题: 标题,
            内容: 内容,
            模板类型: 模板类型,
            自定义数据: 完整数据,
            atAll: 事件类型 === '用户到号' // 到号时@所有人
        });
    } catch (错误) {
        console.error('发送排队通知错误：', 错误);
        return {
            成功: false,
            消息: 错误.message,
            code: 'QUEUE_NOTIFICATION_ERROR'
        };
    }
};

// 根据记录类型和条件查询单条记录
const 查询单条记录 = async (类型, 条件, 重试 = 0) => {
    try {
        // 构建查询条件
        const 查询条件 = {
            '类型': {
                'eq': 类型
            },
            ...条件
        };
        
        // 读取总表数据
        const 记录列表 = await 读取总表数据(查询条件);
        
        // 返回第一条记录
        return 记录列表.length > 0 ? 记录列表[0] : null;
    } catch (错误) {
        console.error('查询单条记录错误：', 错误);
        
        // 重试逻辑
        if (重试 < 重试次数) {
            console.log(`将在${重试间隔}毫秒后重试，重试次数：${重试+1}/${重试次数}`);
            await new Promise(resolve => setTimeout(resolve, 重试间隔));
            return 查询单条记录(类型, 条件, 重试 + 1);
        } else {
            throw 错误;
        }
    }
};

// 根据记录编号查询记录
const 根据记录编号查询 = async (记录编号, 重试 = 0) => {
    try {
        // 构建查询条件
        const 查询条件 = {
            '记录编号': {
                'eq': 记录编号
            }
        };
        
        // 读取总表数据
        const 记录列表 = await 读取总表数据(查询条件);
        
        // 返回第一条记录
        return 记录列表.length > 0 ? 记录列表[0] : null;
    } catch (错误) {
        console.error('根据记录编号查询错误：', 错误);
        
        // 重试逻辑
        if (重试 < 重试次数) {
            console.log(`将在${重试间隔}毫秒后重试，重试次数：${重试+1}/${重试次数}`);
            await new Promise(resolve => setTimeout(resolve, 重试间隔));
            return 根据记录编号查询(记录编号, 重试 + 1);
        } else {
            throw 错误;
        }
    }
};

module.exports = {
    获取访问令牌,
    发送请求,
    读取配置表,
    读取总表数据,
    写入总表数据,
    更新总表数据,
    发送机器人通知,
    查询单条记录,
    根据记录编号查询
};