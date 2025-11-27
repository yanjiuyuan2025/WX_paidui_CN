// 排队服务
const 飞书服务 = require('./飞书服务');
const 微信服务 = require('./微信服务');

// 生成唯一排队号码
const 生成排队号码 = async (校区, 服务类型) => {
    try {
        // 1. 获取当天日期
        const 今天 = new Date().toISOString().split('T')[0];
        
        // 2. 查询当天该校区该服务类型的所有排队记录
        const 查询条件 = {
            '类型': {
                'eq': '排队记录'
            },
            '校区': {
                'eq': 校区
            },
            '服务类型': {
                'eq': 服务类型
            },
            '创建时间': {
                'starts_with': 今天
            }
        };
        
        const 排队记录 = await 飞书服务.读取总表数据(查询条件);
        
        // 3. 计算最大排队号码
        let 最大号码 = 0;
        
        for (const 记录 of 排队记录) {
            const 号码 = parseInt(记录.fields['排队号码'] || 0);
            if (号码 > 最大号码) {
                最大号码 = 号码;
            }
        }
        
        // 4. 生成新的排队号码
        const 新号码 = 最大号码 + 1;
        
        return 新号码;
    } catch (错误) {
        console.error('生成排队号码错误：', 错误);
        throw 错误;
    }
};

// 加入队列
const 加入队列 = async (参数) => {
    try {
        const { openid, 校区, 服务类型 } = 参数;
        
        // 1. 验证参数
        if (!openid || !校区 || !服务类型) {
            throw new Error('缺少必要参数');
        }
        
        // 2. 查询用户信息
        const 用户查询条件 = {
            '微信OpenID': {
                'eq': openid
            }
        };
        
        const 用户 = await 飞书服务.查询单条记录('用户', 用户查询条件);
        
        if (!用户) {
            throw new Error('用户不存在');
        }
        
        // 3. 生成排队号码
        const 排队号码 = await 生成排队号码(校区, 服务类型);
        
        // 4. 创建排队记录
        const 排队记录 = await 飞书服务.写入总表数据({
            '类型': '排队记录',
            '微信OpenID': openid,
            '昵称': 用户.fields['昵称'],
            '头像': 用户.fields['头像'],
            '校区': 校区,
            '服务类型': 服务类型,
            '排队号码': 排队号码,
            '状态': '排队中',
            '过号次数': 0,
            '创建时间': new Date().toISOString(),
            '更新时间': new Date().toISOString()
        });
        
        // 5. 更新用户的校区信息
        await 飞书服务.更新总表数据(用户.record_id, {
            '校区': 校区,
            '更新时间': new Date().toISOString()
        });
        
        // 6. 发送飞书群机器人通知
        await 飞书服务.发送机器人通知({
            标题: '新用户加入队列',
            内容: `用户：${用户.fields['昵称']}\n校区：${校区}\n服务类型：${服务类型}\n排队号码：${排队号码}\n加入时间：${new Date().toLocaleString()}`
        });
        
        // 7. 发送微信加入队列通知
        console.log(`准备发送微信加入队列通知给用户 ${openid}`);
        
        await 微信服务.发送加入队列通知({
            openid: openid,
            昵称: 用户.fields['昵称'],
            排队号码: 排队号码,
            服务类型: 服务类型,
            校区: 校区,
            前面人数: 排队号码 - 1 // 前面等待人数为当前号码减1
        });
        
        console.log(`微信加入队列通知发送成功`);
        
        return {
            状态: '成功',
            数据: {
                排队号码: 排队号码,
                状态: '排队中',
                记录编号: 排队记录.记录.fields['记录编号']
            }
        };
    } catch (错误) {
        console.error('加入队列错误：', 错误);
        throw 错误;
    }
};

// 获取排队状态
const 获取排队状态 = async (参数) => {
    try {
        const { openid } = 参数;
        
        // 1. 验证参数
        if (!openid) {
            throw new Error('缺少openid参数');
        }
        
        // 2. 查询用户的最新排队记录
        const 查询条件 = {
            '类型': {
                'eq': '排队记录'
            },
            '微信OpenID': {
                'eq': openid
            }
        };
        
        const 排队记录 = await 飞书服务.读取总表数据(查询条件);
        
        if (排队记录.length === 0) {
            return {
                状态: '成功',
                数据: null
            };
        }
        
        // 3. 按创建时间排序，获取最新的排队记录
        排队记录.sort((a, b) => {
            return new Date(b.fields['创建时间']) - new Date(a.fields['创建时间']);
        });
        
        const 最新记录 = 排队记录[0];
        const { 校区, 服务类型, 排队号码, 状态 } = 最新记录.fields;
        
        // 4. 计算前面等待的人数
        const 今天 = new Date().toISOString().split('T')[0];
        
        const 等待查询条件 = {
            '类型': {
                'eq': '排队记录'
            },
            '校区': {
                'eq': 校区
            },
            '服务类型': {
                'eq': 服务类型
            },
            '创建时间': {
                'starts_with': 今天
            },
            '状态': {
                'eq': '排队中'
            },
            '排队号码': {
                'lt': 排队号码
            }
        };
        
        const 等待记录 = await 飞书服务.读取总表数据(等待查询条件);
        const 前面人数 = 等待记录.length;
        
        // 5. 获取当前叫到的号码
        const 叫号查询条件 = {
            '类型': {
                'eq': '排队记录'
            },
            '校区': {
                'eq': 校区
            },
            '服务类型': {
                'eq': 服务类型
            },
            '创建时间': {
                'starts_with': 今天
            },
            '状态': {
                'eq': '叫号中'
            }
        };
        
        const 叫号记录 = await 飞书服务.读取总表数据(叫号查询条件);
        const 当前叫号 = 叫号记录.length > 0 ? 叫号记录[0].fields['排队号码'] : 0;
        
        // 6. 计算预计等待时间（假设每个用户办理时间为5分钟）
        const 预计时间 = 前面人数 * 5;
        
        // 7. 发送快到号提醒（如果需要）
        if (状态 === '排队中' && 前面人数 > 0) {
            // 查询用户信息，获取提醒设置
            const 用户查询条件 = {
                '微信OpenID': {
                    'eq': openid
                }
            };
            
            const 用户 = await 飞书服务.查询单条记录('用户', 用户查询条件);
            
            if (用户) {
                // 获取用户的提醒设置，默认为3人
                const 提醒设置 = parseInt(用户.fields['提醒设置'] || 3);
                
                // 如果前面人数小于等于提醒设置，发送快到号提醒
                if (前面人数 <= 提醒设置) {
                    console.log(`准备发送快到号提醒给用户 ${openid}，前面还有${前面人数}人`);
                    
                    const 提醒结果 = await 微信服务.发送快到号提醒({
                        openid: openid,
                        昵称: 最新记录.fields['昵称'],
                        排队号码: 排队号码,
                        服务类型: 服务类型,
                        校区: 校区,
                        前面人数: 前面人数
                    });
                    
                    console.log(`快到号提醒发送结果：${提醒结果 ? '成功' : '失败'}`);
                }
            }
        }
        
        return {
            状态: '成功',
            数据: {
                排队号码: 排队号码,
                前面人数: 前面人数,
                预计时间: 预计时间,
                当前叫号: 当前叫号,
                状态: 状态,
                校区: 校区,
                服务类型: 服务类型,
                记录编号: 最新记录.fields['记录编号']
            }
        };
    } catch (错误) {
        console.error('获取排队状态错误：', 错误);
        throw 错误;
    }
};

// 叫号
const 叫号 = async (参数) => {
    try {
        const { 校区, 服务类型, 审核员 } = 参数;
        
        // 1. 验证参数
        if (!校区 || !服务类型 || !审核员) {
            throw new Error('缺少必要参数');
        }
        
        // 2. 查询下一个需要叫号的用户
        const 今天 = new Date().toISOString().split('T')[0];
        
        const 查询条件 = {
            '类型': {
                'eq': '排队记录'
            },
            '校区': {
                'eq': 校区
            },
            '服务类型': {
                'eq': 服务类型
            },
            '创建时间': {
                'starts_with': 今天
            },
            '状态': {
                'eq': '排队中'
            }
        };
        
        const 排队记录 = await 飞书服务.读取总表数据(查询条件);
        
        if (排队记录.length === 0) {
            throw new Error('当前队列中没有等待的用户');
        }
        
        // 3. 按排队号码排序，获取下一个用户
        排队记录.sort((a, b) => {
            return parseInt(a.fields['排队号码']) - parseInt(b.fields['排队号码']);
        });
        
        const 下一个用户 = 排队记录[0];
        
        // 4. 更新用户状态为叫号中
        await 飞书服务.更新总表数据(下一个用户.record_id, {
            '状态': '叫号中',
            '审核员': 审核员,
            '叫号时间': new Date().toISOString(),
            '更新时间': new Date().toISOString()
        });
        
        // 5. 发送飞书群机器人通知
        await 飞书服务.发送机器人通知({
            标题: '叫号通知',
            内容: `校区：${校区}\n服务类型：${服务类型}\n用户：${下一个用户.fields['昵称']}\n排队号码：${下一个用户.fields['排队号码']}\n审核员：${审核员}\n叫号时间：${new Date().toLocaleString()}`
        });
        
        // 6. 发送微信到号通知
        console.log(`准备发送到号通知给用户 ${下一个用户.fields['微信OpenID']}`);
        
        const 通知结果 = await 微信服务.发送到号通知({
            openid: 下一个用户.fields['微信OpenID'],
            昵称: 下一个用户.fields['昵称'],
            排队号码: 下一个用户.fields['排队号码'],
            服务类型: 服务类型,
            校区: 校区,
            审核员: 审核员
        });
        
        console.log(`到号通知发送结果：${通知结果 ? '成功' : '失败'}`);
        
        return {
            状态: '成功',
            数据: {
                昵称: 下一个用户.fields['昵称'],
                排队号码: 下一个用户.fields['排队号码'],
                状态: '叫号中',
                记录编号: 下一个用户.fields['记录编号']
            }
        };
    } catch (错误) {
        console.error('叫号错误：', 错误);
        throw 错误;
    }
};

// 完成办理
const 完成办理 = async (参数) => {
    try {
        const { 记录编号, 审核员 } = 参数;
        
        // 1. 验证参数
        if (!记录编号 || !审核员) {
            throw new Error('缺少必要参数');
        }
        
        // 2. 查询排队记录
        const 排队记录 = await 飞书服务.根据记录编号查询(记录编号);
        
        if (!排队记录) {
            throw new Error('排队记录不存在');
        }
        
        // 3. 更新用户状态为已完成
        await 飞书服务.更新总表数据(排队记录.record_id, {
            '状态': '已完成',
            '审核员': 审核员,
            '完成时间': new Date().toISOString(),
            '更新时间': new Date().toISOString()
        });
        
        // 4. 发送飞书群机器人通知
        await 飞书服务.发送机器人通知({
            标题: '办理完成',
            内容: `校区：${排队记录.fields['校区']}\n服务类型：${排队记录.fields['服务类型']}\n用户：${排队记录.fields['昵称']}\n排队号码：${排队记录.fields['排队号码']}\n审核员：${审核员}\n完成时间：${new Date().toLocaleString()}`
        });
        
        return {
            状态: '成功',
            数据: {
                记录编号: 记录编号,
                状态: '已完成'
            }
        };
    } catch (错误) {
        console.error('完成办理错误：', 错误);
        throw 错误;
    }
};

// 过号
const 过号 = async (参数) => {
    try {
        const { 记录编号, 审核员 } = 参数;
        
        // 1. 验证参数
        if (!记录编号 || !审核员) {
            throw new Error('缺少必要参数');
        }
        
        // 2. 查询排队记录
        const 排队记录 = await 飞书服务.根据记录编号查询(记录编号);
        
        if (!排队记录) {
            throw new Error('排队记录不存在');
        }
        
        // 3. 更新用户状态为过号
        const 过号次数 = parseInt(排队记录.fields['过号次数'] || 0) + 1;
        
        await 飞书服务.更新总表数据(排队记录.record_id, {
            '状态': '过号',
            '审核员': 审核员,
            '过号次数': 过号次数,
            '过号时间': new Date().toISOString(),
            '更新时间': new Date().toISOString()
        });
        
        // 4. 自动叫下一个号
        const 下一个叫号结果 = await 叫号({
            校区: 排队记录.fields['校区'],
            服务类型: 排队记录.fields['服务类型'],
            审核员: 审核员
        });
        
        // 5. 发送飞书群机器人通知
        await 飞书服务.发送机器人通知({
            标题: '过号通知',
            内容: `校区：${排队记录.fields['校区']}\n服务类型：${排队记录.fields['服务类型']}\n用户：${排队记录.fields['昵称']}\n排队号码：${排队记录.fields['排队号码']}\n审核员：${审核员}\n过号次数：${过号次数}\n过号时间：${new Date().toLocaleString()}`
        });
        
        // 6. 发送微信过号通知
        console.log(`准备发送过号通知给用户 ${排队记录.fields['微信OpenID']}，过号${过号次数}次`);
        
        const 通知结果 = await 微信服务.发送过号通知({
            openid: 排队记录.fields['微信OpenID'],
            昵称: 排队记录.fields['昵称'],
            排队号码: 排队记录.fields['排队号码'],
            服务类型: 排队记录.fields['服务类型'],
            校区: 排队记录.fields['校区'],
            过号次数: 过号次数
        });
        
        console.log(`过号通知发送结果：${通知结果 ? '成功' : '失败'}`);
        
        return {
            状态: '成功',
            数据: {
                记录编号: 记录编号,
                状态: '过号',
                过号次数: 过号次数,
                下一个用户: 下一个叫号结果.data
            }
        };
    } catch (错误) {
        console.error('过号错误：', 错误);
        throw 错误;
    }
};

// 退出排队
const 退出排队 = async (参数) => {
    try {
        const { openid } = 参数;
        
        // 1. 验证参数
        if (!openid) {
            throw new Error('缺少openid参数');
        }
        
        // 2. 查询用户的最新排队记录
        const 查询条件 = {
            '类型': {
                'eq': '排队记录'
            },
            '微信OpenID': {
                'eq': openid
            }
        };
        
        const 排队记录 = await 飞书服务.读取总表数据(查询条件);
        
        if (排队记录.length === 0) {
            throw new Error('没有找到排队记录');
        }
        
        // 3. 按创建时间排序，获取最新的排队记录
        排队记录.sort((a, b) => {
            return new Date(b.fields['创建时间']) - new Date(a.fields['创建时间']);
        });
        
        const 最新记录 = 排队记录[0];
        
        // 4. 检查记录状态
        if (最新记录.fields['状态'] === '已完成' || 最新记录.fields['状态'] === '已退出') {
            throw new Error('该排队记录已完成或已退出');
        }
        
        // 5. 更新用户状态为已退出
        await 飞书服务.更新总表数据(最新记录.record_id, {
            '状态': '已退出',
            '退出时间': new Date().toISOString(),
            '更新时间': new Date().toISOString()
        });
        
        // 6. 发送飞书群机器人通知
        await 飞书服务.发送机器人通知({
            标题: '退出排队',
            内容: `校区：${最新记录.fields['校区']}\n服务类型：${最新记录.fields['服务类型']}\n用户：${最新记录.fields['昵称']}\n排队号码：${最新记录.fields['排队号码']}\n退出时间：${new Date().toLocaleString()}`
        });
        
        // 7. 发送微信退出排队通知
        console.log(`准备发送退出排队通知给用户 ${openid}`);
        
        const 通知结果 = await 微信服务.发送退出排队通知({
            openid: openid,
            昵称: 最新记录.fields['昵称'],
            排队号码: 最新记录.fields['排队号码'],
            服务类型: 最新记录.fields['服务类型'],
            校区: 最新记录.fields['校区']
        });
        
        console.log(`退出排队通知发送结果：${通知结果 ? '成功' : '失败'}`);
        
        return {
            状态: '成功',
            数据: {
                记录编号: 最新记录.fields['记录编号'],
                状态: '已退出'
            }
        };
    } catch (错误) {
        console.error('退出排队错误：', 错误);
        throw 错误;
    }
};

// 重新排队
const 重新排队 = async (参数) => {
    try {
        const { openid, 校区, 服务类型 } = 参数;
        
        // 1. 验证参数
        if (!openid || !校区 || !服务类型) {
            throw new Error('缺少必要参数');
        }
        
        // 2. 查询用户信息
        const 用户查询条件 = {
            '微信OpenID': {
                'eq': openid
            }
        };
        
        const 用户 = await 飞书服务.查询单条记录('用户', 用户查询条件);
        
        if (!用户) {
            throw new Error('用户不存在');
        }
        
        // 3. 生成新的排队号码
        const 新排队号码 = await 生成排队号码(校区, 服务类型);
        
        // 4. 创建新的排队记录
        const 新排队记录 = await 飞书服务.写入总表数据({
            '类型': '排队记录',
            '微信OpenID': openid,
            '昵称': 用户.fields['昵称'],
            '头像': 用户.fields['头像'],
            '校区': 校区,
            '服务类型': 服务类型,
            '排队号码': 新排队号码,
            '状态': '排队中',
            '过号次数': 0,
            '创建时间': new Date().toISOString(),
            '更新时间': new Date().toISOString()
        });
        
        // 5. 发送飞书群机器人通知
        await 飞书服务.发送机器人通知({
            标题: '重新排队',
            内容: `用户：${用户.fields['昵称']}\n校区：${校区}\n服务类型：${服务类型}\n新排队号码：${新排队号码}\n重新排队时间：${new Date().toLocaleString()}`
        });
        
        // 6. 发送微信重新排队通知
        console.log(`准备发送微信重新排队通知给用户 ${openid}`);
        
        await 微信服务.发送加入队列通知({
            openid: openid,
            昵称: 用户.fields['昵称'],
            排队号码: 新排队号码,
            服务类型: 服务类型,
            校区: 校区,
            前面人数: 新排队号码 - 1 // 前面等待人数为当前号码减1
        });
        
        console.log(`微信重新排队通知发送成功`);
        
        return {
            状态: '成功',
            数据: {
                排队号码: 新排队号码,
                状态: '排队中',
                记录编号: 新排队记录.记录.fields['记录编号']
            }
        };
    } catch (错误) {
        console.error('重新排队错误：', 错误);
        throw 错误;
    }
};

// 获取队列列表
const 获取队列列表 = async (参数) => {
    try {
        const { 校区, 服务类型, 页码 = 1, 每页条数 = 10 } = 参数;
        
        // 1. 构建查询条件
        const 查询条件 = {
            '类型': {
                'eq': '排队记录'
            }
        };
        
        // 添加校区筛选
        if (校区) {
            查询条件['校区'] = {
                'eq': 校区
            };
        }
        
        // 添加服务类型筛选
        if (服务类型) {
            查询条件['服务类型'] = {
                'eq': 服务类型
            };
        }
        
        // 2. 查询所有符合条件的记录
        const 所有记录 = await 飞书服务.读取总表数据(查询条件);
        
        // 3. 分页处理
        const 起始索引 = (页码 - 1) * 每页条数;
        const 结束索引 = 起始索引 + 每页条数;
        const 分页记录 = 所有记录.slice(起始索引, 结束索引);
        
        // 4. 格式化数据
        const 格式化记录 = 分页记录.map(记录 => ({
            ...记录.fields,
            记录编号: 记录.fields['记录编号'],
            系统记录ID: 记录.record_id
        }));
        
        return {
            状态: '成功',
            数据: {
                列表: 格式化记录,
                总数: 所有记录.length,
                页码: parseInt(页码),
                每页条数: parseInt(每页条数)
            }
        };
    } catch (错误) {
        console.error('获取队列列表错误：', 错误);
        throw 错误;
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