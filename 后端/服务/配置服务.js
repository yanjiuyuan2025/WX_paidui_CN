// 配置服务
const 飞书服务 = require('./飞书服务');

// 全局缓存的配置数据
let 配置缓存 = {};
let 配置更新时间 = 0;

// 配置缓存有效期（5分钟）
const 配置缓存有效期 = 5 * 60 * 1000;

// 自动同步频率（5分钟）
const 自动同步频率 = 5 * 60 * 1000;

// 重试次数
const 重试次数 = 3;

// 重试间隔（1分钟）
const 重试间隔 = 60 * 1000;

// 获取配置
const 获取配置 = async () => {
    // 检查配置缓存是否有效
    if (Object.keys(配置缓存).length > 0 && Date.now() < 配置更新时间 + 配置缓存有效期) {
        return 配置缓存;
    }

    try {
        // 从飞书配置表读取数据
        const 配置数据 = await 飞书服务.读取配置表();
        
        // 更新缓存
        配置缓存 = 配置数据;
        配置更新时间 = Date.now();
        
        return 配置数据;
    } catch (错误) {
        console.error('获取配置错误：', 错误);
        
        // 如果缓存存在，返回缓存数据
        if (Object.keys(配置缓存).length > 0) {
            return 配置缓存;
        }
        
        throw 错误;
    }
};

// 手动同步配置
const 手动同步 = async () => {
    try {
        // 使用带重试机制的同步函数
        const 配置数据 = await 同步配置数据();
        
        return 配置数据;
    } catch (错误) {
        console.error('手动同步配置错误：', 错误);
        throw 错误;
    }
};

// 获取服务类型列表
const 获取服务类型列表 = async () => {
    const 配置 = await 获取配置();
    return 配置.服务类型 || [];
};

// 获取校区列表
const 获取校区列表 = async () => {
    const 配置 = await 获取配置();
    return 配置.校区列表 || [];
};

// 获取飞书机器人URL
const 获取飞书机器人URL = async () => {
    const 配置 = await 获取配置();
    return 配置.飞书机器人URL || '';
};

// 检查是否开启每日统计报告
const 检查每日统计报告开关 = async () => {
    const 配置 = await 获取配置();
    return 配置.每日统计报告开关 || false;
};

// 同步配置数据（带重试机制）
const 同步配置数据 = async (重试 = 0) => {
    try {
        console.log('开始同步飞书配置数据...');
        
        // 从飞书配置表读取数据
        const 配置数据 = await 飞书服务.读取配置表();
        
        // 更新缓存
        配置缓存 = 配置数据;
        配置更新时间 = Date.now();
        
        console.log('飞书配置数据同步成功:', 配置数据);
        return 配置数据;
    } catch (错误) {
        console.error('飞书配置数据同步失败:', 错误.message);
        
        // 重试逻辑 - 只有网络错误或服务器错误才重试，配置错误不重试
        if (重试 < 重试次数 && !错误.message.includes('未配置') && !错误.message.includes('默认值')) {
            console.log(`将在${重试间隔/1000}秒后重试，重试次数：${重试+1}/${重试次数}`);
            return new Promise((resolve, reject) => {
                setTimeout(async () => {
                    try {
                        const 结果 = await 同步配置数据(重试 + 1);
                        resolve(结果);
                    } catch (重试错误) {
                        reject(重试错误);
                    }
                }, 重试间隔);
            });
        } else {
            // 如果是配置错误，只记录一次，不重试
            if (错误.message.includes('未配置') || 错误.message.includes('默认值')) {
                console.error('配置错误，需要手动修改.env文件后重启服务:', 错误.message);
                // 不抛出错误，避免服务崩溃
                return 配置缓存;
            }
            throw new Error(`飞书配置数据同步失败，已重试${重试次数}次：${错误.message}`);
        }
    }
};

// 启动自动同步
const 启动自动同步 = () => {
    // 立即同步一次
    同步配置数据().catch(错误 => {
        console.error('初始同步配置数据失败:', 错误);
    });
    
    // 设置定时同步
    setInterval(() => {
        同步配置数据().catch(错误 => {
            console.error('定时同步配置数据失败:', 错误);
        });
    }, 自动同步频率);
    
    console.log(`自动同步已启动，同步频率：${自动同步频率/1000/60}分钟`);
};

// 启动自动同步
启动自动同步();

module.exports = {
    获取配置,
    手动同步,
    获取服务类型列表,
    获取校区列表,
    获取飞书机器人URL,
    检查每日统计报告开关
};