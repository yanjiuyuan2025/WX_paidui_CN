<template>
  <div class="排队页面">
    <!-- 顶部栏 -->
    <div class="顶部栏">
      <h2 class="欢迎信息">欢迎，{{ 用户昵称 || '用户' }}</h2>
      <el-button 
        type="text" 
        @click="手动同步" 
        class="同步按钮" 
        :loading="同步中"
        circle
      >
        <el-icon :class="{ '旋转动画': 同步中 }"><Refresh /></el-icon>
      </el-button>
    </div>
    
    <!-- 主要内容 -->
    <div class="主要内容">
      <!-- 选择区域 -->
      <div class="选择区域" :class="{ '卡片动画': 已加入队列 }">
        <el-card 
          shadow="hover" 
          :body-style="{ padding: '24px' }"
          class="选择卡片"
        >
          <h3 class="卡片标题">选择服务</h3>
          
          <!-- 校区选择 -->
          <div class="选择项">
            <el-form-item label="校区" :label-width="'80px'">
              <el-select 
                v-model="选择的校区" 
                placeholder="请选择校区" 
                class="选择框"
                filterable
                clearable
                @change="校区变更"
              >
                <el-option
                  v-for="校区 in 校区列表"
                  :key="校区"
                  :label="校区"
                  :value="校区"
                />
              </el-select>
            </el-form-item>
          </div>
          
          <!-- 服务类型选择 -->
          <div class="选择项">
            <el-form-item label="服务类型" :label-width="'80px'">
              <el-select 
                v-model="选择的服务类型" 
                placeholder="请选择服务类型" 
                class="选择框"
                filterable
                clearable
                @change="服务类型变更"
              >
                <el-option
                  v-for="服务 in 服务类型列表"
                  :key="服务"
                  :label="服务"
                  :value="服务"
                />
              </el-select>
            </el-form-item>
          </div>
          
          <!-- 当前队列信息（如果已选择） -->
          <div v-if="选择的校区 && 选择的服务类型" class="队列预览信息">
            <el-descriptions :column="1" border>
              <el-descriptions-item label="当前队列状态">
                <span v-if="队列预览.排队人数 > 0" class="队列人数提示">
                  <el-icon color="#409eff"><WarningFilled /></el-icon>
                  当前队列：{{ 队列预览.排队人数 }}人在排队，预计等待：{{ 队列预览.预计总时间 }}分钟
                </span>
                <span v-else class="队列空闲提示">
                  <el-icon color="#67c23a"><Check /></el-icon>
                  当前队列为空，无需等待
                </span>
              </el-descriptions-item>
            </el-descriptions>
          </div>
          
          <!-- 加入队列按钮 -->
          <div class="按钮区域">
            <el-button 
              type="primary" 
              size="large" 
              @click="加入队列"
              :disabled="!选择的校区 || !选择的服务类型"
              :loading="加入队列中"
              class="加入队列按钮"
            >
              {{ 排队状态 ? '重新排队' : '加入队列' }}
            </el-button>
          </div>
        </el-card>
      </div>
      
      <!-- 排队状态区域 -->
      <transition name="淡入淡出">
        <div v-if="排队状态" class="状态区域" :class="{ '卡片动画': 显示状态卡片 }">
          <el-card 
            shadow="hover" 
            :body-style="{ padding: '24px' }"
            class="状态卡片"
          >
            <div class="卡片头部">
              <h3 class="卡片标题">排队状态</h3>
              <el-tag 
                :type="获取状态类型(排队状态.状态)" 
                effect="dark"
                class="状态标签"
              >
                {{ 排队状态.状态 }}
              </el-tag>
            </div>
            
            <!-- 排队号码展示 -->
            <div class="排队号码展示" :class="{ '高亮动画': 排队状态.状态 === '叫号中' }">
              <div class="号码标签">您的排队号码</div>
              <div class="排队号码">{{ 排队状态.排队号码 }}</div>
            </div>
            
            <!-- 实时状态 -->
            <div class="实时状态">
              <div class="状态网格">
                <div class="状态项">
                  <el-icon :color="状态颜色['前面等待人数']"><Timer /></el-icon>
                  <div class="状态内容">
                    <div class="状态值">{{ 排队状态.前面人数 }}</div>
                    <div class="状态描述">前面等待</div>
                  </div>
                </div>
                
                <div class="状态项">
                  <el-icon :color="状态颜色['预计时间']"><Clock /></el-icon>
                  <div class="状态内容">
                    <div class="状态值">{{ 排队状态.预计时间 }}</div>
                    <div class="状态描述">预计等待(分钟)</div>
                  </div>
                </div>
                
                <div class="状态项">
                  <el-icon :color="状态颜色['当前叫号']"><Bell /></el-icon>
                  <div class="状态内容">
                    <div class="状态值">{{ 排队状态.当前叫号 }}</div>
                    <div class="状态描述">当前叫号</div>
                  </div>
                </div>
              </div>
            </div>
            
            <!-- 进度条显示 -->
            <div class="进度条区域">
              <div class="进度标签">
                <span>排队进度</span>
                <span class="进度百分比">{{ 计算排队进度 }}%</span>
              </div>
              <el-progress 
                :percentage="计算排队进度" 
                :color="自定义进度颜色" 
                :status="进度状态"
                show-text
                stroke-width="10"
              />
            </div>
            
            <!-- 快到号提醒设置 -->
            <div class="提醒设置" :class="{ '高亮': 接近提醒条件 }">
              <el-form-item label="快到号提醒" :label-width="'120px'">
                <div class="提醒设置内容">
                  <span>当前面人数<=</span>
                  <el-input-number 
                    v-model="提醒设置值" 
                    :min="1" 
                    :max="10" 
                    size="small"
                    class="提醒输入"
                    @change="提醒值变更"
                  />
                  <span>时提醒我</span>
                  <el-button 
                    type="primary" 
                    size="small" 
                    @click="保存提醒设置"
                    :loading="保存提醒设置中"
                    class="保存提醒设置按钮"
                  >
                    <el-icon><Check /></el-icon>
                    保存设置
                  </el-button>
                </div>
              </el-form-item>
            </div>
            
            <!-- 操作按钮区域 -->
            <div class="操作按钮区域">
              <el-button 
                v-if="排队状态 && 排队状态.状态 === '排队中'" 
                type="danger" 
                @click="退出排队"
                class="退出排队按钮"
              >
                <el-icon><Close /></el-icon>
                退出排队
              </el-button>
              <el-button 
                v-if="排队状态 && 排队状态.状态 === '过号'" 
                type="primary" 
                @click="重新排队"
                class="重新排队按钮"
              >
                <el-icon><Refresh /></el-icon>
                重新排队
              </el-button>
              <el-button 
                v-if="排队状态 && 排队状态.状态 === '过号'" 
                type="danger" 
                @click="退出排队"
                class="退出排队按钮"
              >
                <el-icon><Close /></el-icon>
                退出排队
              </el-button>
              <el-button 
                v-if="排队状态 && ['已完成', '已取消', '已退出'].includes(排队状态.状态)" 
                type="primary" 
                @click="重新排队"
                class="重新排队按钮"
              >
                <el-icon><Refresh /></el-icon>
                重新排队
              </el-button>
              <el-button 
                v-if="排队状态 && 排队状态.状态 === '叫号中'" 
                type="success" 
                @click="确认已到号"
                class="确认已到号按钮"
              >
                <el-icon><Check /></el-icon>
                我已到号
              </el-button>
            </div>
          </el-card>
        </div>
      </transition>
      
      <!-- 实时叫号展示 -->
      <div class="叫号展示区域">
        <el-card shadow="hover" class="叫号展示卡片">
          <h3 class="卡片标题">实时叫号</h3>
          <div class="实时叫号内容">
            <div class="当前叫号">
              <div class="叫号标签">正在呼叫</div>
              <div class="叫号号码">{{ 当前叫号信息.排队号码 || '--' }}</div>
              <div class="叫号提示">{{ 当前叫号信息.提示 || '暂无叫号信息' }}</div>
            </div>
            <div class="下一个叫号" v-if="下一个叫号信息.排队号码">
              <div class="下一个标签">下一位</div>
              <div class="下一个号码">{{ 下一个叫号信息.排队号码 }}</div>
            </div>
          </div>
        </el-card>
      </div>
      
      <!-- 历史记录按钮 -->
      <div class="历史记录区域">
        <el-button 
          type="primary" 
          plain
          @click="查看历史记录" 
          class="历史记录按钮"
        >
          <el-icon><Document /></el-icon>
          查看历史记录
        </el-button>
      </div>
      
      <!-- 实时更新提示 -->
      <div v-if="自动更新中" class="自动更新提示">
        <el-tag size="small" type="info" effect="plain">数据自动更新中...</el-tag>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, onUnmounted } from 'vue'
import { Refresh, Document, Timer, Clock, Bell, Check, Close, WarningFilled } from '@element-plus/icons-vue'
import 请求工具 from '../../工具/请求工具'
import { ElMessage, ElMessageBox } from 'element-plus'

// 响应式数据
const 用户昵称 = ref('')
const 校区列表 = ref([])
const 服务类型列表 = ref([])
const 选择的校区 = ref('')
const 选择的服务类型 = ref('')
const 排队状态 = ref(null)
const 提醒设置值 = ref(3)
const 同步中 = ref(false)
const 保存提醒设置中 = ref(false)
const 加入队列中 = ref(false)
const 自动更新中 = ref(false)
const 已加入队列 = ref(false)
const 显示状态卡片 = ref(false)
const 自动更新定时器 = ref(null)

// 队列预览信息
const 队列预览 = ref({
  排队人数: 0,
  预计总时间: 0
})

// 当前叫号信息
const 当前叫号信息 = ref({
  排队号码: '',
  提示: ''
})

// 下一个叫号信息
const 下一个叫号信息 = ref({
  排队号码: ''
})

// 获取状态类型对应的标签类型
const 获取状态类型 = (状态) => {
  const 状态类型映射 = {
    '排队中': 'info',
    '叫号中': 'warning',
    '已完成': 'success',
    '已取消': 'danger',
    '过号': 'warning',
    '已退出': 'info'
  }
  return 状态类型映射[状态] || 'info'
}

// 计算属性：状态颜色
const 状态颜色 = computed(() => ({
  '前面等待人数': '#409eff',
  '预计时间': '#67c23a',
  '当前叫号': '#f56c6c',
  '默认': '#909399'
}))

// 计算属性：计算排队进度
const 计算排队进度 = computed(() => {
  if (!排队状态.value) return 0
  
  const 当前号 = parseInt(排队状态.value.当前叫号.replace(/[^0-9]/g, '')) || 0
  const 我的号 = parseInt(排队状态.value.排队号码.replace(/[^0-9]/g, '')) || 0
  
  if (当前号 === 0 || 我的号 === 0) return 0
  if (我的号 <= 当前号) return 100
  
  const 进度 = Math.min(90, Math.floor((当前号 / 我的号) * 100))
  return 进度
})

// 计算属性：自定义进度颜色
const 自定义进度颜色 = computed(() => {
  const 进度 = 计算排队进度.value
  if (进度 >= 80) return '#67c23a'
  if (进度 >= 50) return '#e6a23c'
  return '#409eff'
})

// 计算属性：进度状态
const 进度状态 = computed(() => {
  if (!排队状态.value) return 'info'
  
  switch (排队状态.value.状态) {
    case '已完成':
      return 'success'
    case '已取消':
    case '已退出':
      return 'exception'
    case '过号':
      return 'warning'
    case '叫号中':
      return 'warning'
    default:
      return 'info'
  }
})

// 计算属性：是否接近提醒条件
const 接近提醒条件 = computed(() => {
  if (!排队状态.value) return false
  return 排队状态.value.前面人数 <= 提醒设置值.value
})

// 监听接近提醒条件变化，发出提醒
接近提醒条件.value && ElMessage.success({
  message: `即将到您，请留意叫号！`,
  duration: 5000,
  showClose: true
})

// 自动更新数据
const 自动更新数据 = async () => {
  if (!排队状态.value) return
  
  try {
    自动更新中.value = true
    await 获取排队状态()
    await 获取实时叫号信息()
  } catch (错误) {
    // 静默错误处理，不干扰用户
  } finally {
    自动更新中.value = false
  }
}

// 设置自动更新定时器
const 设置自动更新定时器 = () => {
  // 清除已存在的定时器
  if (自动更新定时器.value) {
    clearInterval(自动更新定时器.value)
  }
  
  // 设置新的定时器，每30秒自动更新一次
  自动更新定时器.value = setInterval(() => {
    自动更新数据()
  }, 30000)
}

// 清理定时器
onUnmounted(() => {
  if (自动更新定时器.value) {
    clearInterval(自动更新定时器.value)
  }
})

// 校区变更处理
const 校区变更 = async () => {
  await 获取队列预览信息()
}

// 服务类型变更处理
const 服务类型变更 = async () => {
  await 获取队列预览信息()
}

// 提醒值变更处理
const 提醒值变更 = () => {
  // 可以在这里添加即时保存或其他逻辑
}

// 获取队列预览信息
const 获取队列预览信息 = async () => {
  if (!选择的校区.value || !选择的服务类型.value) return
  
  try {
    const 结果 = await 请求工具.get('/queue/preview', {
      params: {
        校区: 选择的校区.value,
        服务类型: 选择的服务类型.value
      }
    })
    
    if (结果.状态 === '成功') {
      队列预览.value = 结果.data || {
        排队人数: 0,
        预计总时间: 0
      }
    }
  } catch (错误) {
    console.error('获取队列预览失败：', 错误)
    // 不显示错误信息，避免干扰用户
  }
}

// 获取实时叫号信息
const 获取实时叫号信息 = async () => {
  try {
    const 结果 = await 请求工具.get('/queue/current-call')
    
    if (结果.状态 === '成功') {
      当前叫号信息.value = 结果.data.当前叫号 || {
        排队号码: '',
        提示: ''
      }
      
      下一个叫号信息.value = 结果.data.下一个叫号 || {
        排队号码: ''
      }
    }
  } catch (错误) {
    console.error('获取实时叫号信息失败：', 错误)
  }
}

// 获取配置数据
const 获取配置数据 = async () => {
  try {
    const 结果 = await 请求工具.get('/config/get')
    if (结果.状态 === '成功') {
      校区列表.value = 结果.data.校区列表 || []
      服务类型列表.value = 结果.data.服务类型 || []
    }
  } catch (错误) {
    ElMessage.error('获取配置数据失败：' + 错误.message)
  }
}

// 获取排队状态
const 获取排队状态 = async () => {
  try {
    const 结果 = await 请求工具.get('/queue/status')
    if (结果.状态 === '成功') {
      排队状态.value = 结果.data
    }
  } catch (错误) {
    // 如果没有排队状态，不显示错误信息
    if (错误.message !== '请求失败') {
      ElMessage.error('获取排队状态失败：' + 错误.message)
    }
  }
}

// 手动同步数据
const 手动同步 = async () => {
  try {
    同步中.value = true
    const 结果 = await 请求工具.post('/config/sync')
    if (结果.状态 === '成功') {
      ElMessage.success({
        message: '数据同步成功',
        duration: 2000
      })
      // 重新获取配置数据
      await 获取配置数据()
      await 获取排队状态()
      await 获取实时叫号信息()
    }
  } catch (错误) {
    ElMessage.error({
      message: '数据同步失败：' + 错误.message,
      duration: 3000,
      showClose: true
    })
  } finally {
    同步中.value = false
  }
}

// 加入队列
const 加入队列 = async () => {
  try {
    if (!选择的校区.value || !选择的服务类型.value) {
      ElMessage.warning('请选择校区和服务类型')
      return
    }
    
    加入队列中.value = true
    
    const 结果 = await 请求工具.post('/queue/join', {
      校区: 选择的校区.value,
      服务类型: 选择的服务类型.value
    })
    
    if (结果.状态 === '成功') {
      ElMessage.success({
        message: '加入队列成功',
        duration: 2000,
        showClose: true
      })
      
      // 标记已加入队列
      已加入队列.value = true
      
      // 重新获取排队状态
      await 获取排队状态()
      
      // 延迟显示状态卡片，展示动画效果
      setTimeout(() => {
        显示状态卡片.value = true
      }, 300)
      
      // 设置自动更新
      设置自动更新定时器()
    }
  } catch (错误) {
    ElMessage.error({
      message: '加入队列失败：' + 错误.message,
      duration: 3000,
      showClose: true
    })
  } finally {
    加入队列中.value = false
  }
}

// 确认已到号
const 确认已到号 = async () => {
  try {
    const 结果 = await 请求工具.post('/queue/confirm-arrival', {
      记录编号: 排队状态.value?.记录编号
    })
    
    if (结果.状态 === '成功') {
      ElMessage.success({
        message: '已确认到号，请及时前往办理',
        duration: 2000
      })
    }
  } catch (错误) {
    ElMessage.error({
      message: '确认失败：' + 错误.message,
      duration: 3000,
      showClose: true
    })
  }
}

// 退出排队
const 退出排队 = async () => {
  try {
    // 二次确认
    await ElMessageBox.confirm(
      '确定要退出排队吗？退出后需要重新排队，当前排队进度将丢失。', 
      '确认退出', 
      {
        confirmButtonText: '确认退出',
        cancelButtonText: '取消',
        type: 'warning',
        confirmButtonClass: 'el-button--danger',
        closeOnClickModal: false,
        showClose: true
      }
    )
    
    const 结果 = await 请求工具.post('/queue/exit')
    
    if (结果.状态 === '成功') {
      ElMessage.success({
        message: '退出排队成功',
        duration: 2000
      })
      
      // 移除状态卡片，展示动画效果
      显示状态卡片.value = false
      setTimeout(() => {
        排队状态.value = null
        已加入队列.value = false
      }, 300)
      
      // 清除自动更新定时器
      if (自动更新定时器.value) {
        clearInterval(自动更新定时器.value)
      }
    }
  } catch (错误) {
    if (错误 !== 'cancel') {
      ElMessage.error({
        message: '退出排队失败：' + 错误.message,
        duration: 3000,
        showClose: true
      })
    }
  }
}

// 重新排队
const 重新排队 = async () => {
  try {
    // 如果没有选择校区和服务类型，使用之前的选择
    if (!选择的校区.value && 排队状态.value) {
      选择的校区.value = 排队状态.value.校区
    }
    if (!选择的服务类型.value && 排队状态.value) {
      选择的服务类型.value = 排队状态.value.服务类型
    }
    
    if (!选择的校区.value || !选择的服务类型.value) {
      ElMessage.warning('请选择校区和服务类型')
      return
    }
    
    const 结果 = await 请求工具.post('/queue/rejoin', {
      校区: 选择的校区.value,
      服务类型: 选择的服务类型.value
    })
    
    if (结果.状态 === '成功') {
      ElMessage.success({
        message: '重新排队成功',
        duration: 2000
      })
      
      // 重新获取排队状态
      await 获取排队状态()
      
      // 确保状态卡片显示
      显示状态卡片.value = true
      已加入队列.value = true
      
      // 设置自动更新
      设置自动更新定时器()
    }
  } catch (错误) {
    ElMessage.error({
      message: '重新排队失败：' + 错误.message,
      duration: 3000,
      showClose: true
    })
  }
}

// 查看历史记录
const 查看历史记录 = () => {
  // 这里可以实现历史记录功能
  ElMessage.info({
    message: '历史记录功能待实现',
    duration: 2000
  })
}

// 保存提醒设置
const 保存提醒设置 = async () => {
  try {
    保存提醒设置中.value = true
    const 结果 = await 请求工具.post('/user/reminder-setting', {
      提醒设置: 提醒设置值.value
    })
    
    if (结果.状态 === '成功') {
      ElMessage.success({
        message: '提醒设置保存成功',
        duration: 2000
      })
    }
  } catch (错误) {
    ElMessage.error({
      message: '保存提醒设置失败：' + 错误.message,
      duration: 3000,
      showClose: true
    })
  } finally {
    保存提醒设置中.value = false
  }
}

// 页面加载时获取数据
onMounted(async () => {
  // 获取用户信息
  try {
    const 用户结果 = await 请求工具.get('/user/info')
    if (用户结果.状态 === '成功') {
      用户昵称.value = 用户结果.data.昵称 || '用户'
      // 获取用户的提醒设置
      提醒设置值.value = 用户结果.data.提醒设置 || 3
    }
  } catch (错误) {
    console.error('获取用户信息失败：', 错误)
  }
  
  // 获取配置数据
  await 获取配置数据()
  
  // 获取排队状态
  await 获取排队状态()
  
  // 获取实时叫号信息
  await 获取实时叫号信息()
  
  // 如果已经在排队中，设置自动更新
  if (排队状态.value) {
    已加入队列.value = true
    显示状态卡片.value = true
    设置自动更新定时器()
  }
})
</script>

<style scoped>
/* 基础样式 */
.排队页面 {
  padding: 20px;
  background-color: #f5f7fa;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}

/* 顶部栏 */
.顶部栏 {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  padding: 15px 20px;
  background: #ffffff;
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
}

.欢迎信息 {
  font-size: 24px;
  font-weight: bold;
  color: #303133;
  margin: 0;
}

.同步按钮 {
  color: #409eff;
  transition: all 0.3s ease;
}

.同步按钮:hover {
  color: #66b1ff;
  transform: scale(1.1);
}

/* 主要内容 */
.主要内容 {
  max-width: 800px;
  margin: 0 auto;
  position: relative;
}

/* 卡片基础样式 */
.选择卡片,
.状态卡片,
.叫号展示卡片 {
  border-radius: 16px;
  overflow: hidden;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.选择区域,
.状态区域,
.叫号展示区域 {
  margin-bottom: 25px;
}

/* 卡片标题 */
.卡片标题 {
  font-size: 20px;
  font-weight: bold;
  color: #303133;
  margin: 0 0 24px 0;
  position: relative;
}

/* 选择区域 */
.选择项 {
  margin-bottom: 24px;
}

.选择框 {
  width: 100%;
  border-radius: 8px;
}

.队列预览信息 {
  margin-bottom: 20px;
  padding: 15px;
  background-color: #f0f9ff;
  border: 1px solid #b3e5fc;
  border-radius: 8px;
}

.队列人数提示,
.队列空闲提示 {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  line-height: 1.6;
}

.队列人数提示 {
  color: #0277bd;
}

.队列空闲提示 {
  color: #2e7d32;
}

/* 按钮区域 */
.按钮区域 {
  text-align: center;
  margin-top: 30px;
}

.加入队列按钮 {
  padding: 12px 48px;
  font-size: 18px;
  font-weight: bold;
  border-radius: 30px;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.加入队列按钮:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(64, 158, 255, 0.4);
}

/* 状态卡片头部 */
.卡片头部 {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.状态标签 {
  padding: 6px 12px;
  font-size: 14px;
  font-weight: 500;
}

/* 排队号码展示 */
.排队号码展示 {
  text-align: center;
  margin-bottom: 32px;
  padding: 24px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 16px;
  color: white;
  box-shadow: 0 4px 20px rgba(102, 126, 234, 0.3);
}

.号码标签 {
  font-size: 16px;
  opacity: 0.9;
  margin-bottom: 12px;
}

.排队号码 {
  font-size: 48px;
  font-weight: bold;
  letter-spacing: 2px;
  font-family: 'Arial', sans-serif;
}

/* 实时状态 */
.实时状态 {
  margin-bottom: 32px;
}

.状态网格 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
}

.状态项 {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  background: #ffffff;
  border: 1px solid #e4e7ed;
  border-radius: 12px;
  transition: all 0.3s ease;
}

.状态项:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
}

.状态内容 {
  flex: 1;
}

.状态值 {
  font-size: 28px;
  font-weight: bold;
  color: #303133;
  margin-bottom: 4px;
}

.状态描述 {
  font-size: 14px;
  color: #909399;
}

/* 进度条区域 */
.进度条区域 {
  margin-bottom: 28px;
}

.进度标签 {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  font-size: 14px;
  color: #606266;
}

.进度百分比 {
  font-weight: bold;
  color: #409eff;
}

/* 提醒设置 */
.提醒设置 {
  margin-top: 20px;
  padding: 20px;
  background-color: #fafafa;
  border-radius: 12px;
  border: 1px solid #ebeef5;
  transition: all 0.3s ease;
}

.提醒设置:hover,
.提醒设置.高亮 {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
  border-color: #409eff;
  background-color: #ecf5ff;
}

.提醒设置内容 {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 15px;
  flex-wrap: wrap;
}

.提醒设置内容 span {
  font-size: 14px;
  color: #606266;
  font-weight: 500;
}

.提醒输入 {
  width: 100px;
}

/* 操作按钮区域 */
.操作按钮区域 {
  margin-top: 32px;
  text-align: center;
  display: flex;
  justify-content: center;
  gap: 16px;
  flex-wrap: wrap;
}

.退出排队按钮,
.重新排队按钮,
.确认已到号按钮 {
  padding: 12px 32px;
  font-size: 16px;
  font-weight: 500;
  border-radius: 8px;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  min-width: 140px;
}

.退出排队按钮:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(245, 108, 108, 0.3);
}

.重新排队按钮:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(64, 158, 255, 0.3);
}

.确认已到号按钮:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(103, 194, 58, 0.3);
}

/* 叫号展示 */
.叫号展示卡片 {
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
}

.实时叫号内容 {
  display: flex;
  justify-content: space-around;
  align-items: center;
  gap: 30px;
}

.当前叫号 {
  text-align: center;
}

.叫号标签 {
  font-size: 16px;
  color: #606266;
  margin-bottom: 12px;
}

.叫号号码 {
  font-size: 40px;
  font-weight: bold;
  color: #f56c6c;
  margin-bottom: 8px;
  font-family: 'Arial', sans-serif;
}

.叫号提示 {
  font-size: 14px;
  color: #909399;
}

.下一个叫号 {
  text-align: center;
  opacity: 0.7;
}

.下一个标签 {
  font-size: 14px;
  color: #606266;
  margin-bottom: 8px;
}

.下一个号码 {
  font-size: 24px;
  font-weight: bold;
  color: #909399;
  font-family: 'Arial', sans-serif;
}

/* 历史记录按钮 */
.历史记录区域 {
  text-align: center;
  margin-top: 30px;
}

.历史记录按钮 {
  padding: 10px 32px;
  font-size: 16px;
  border-radius: 8px;
  transition: all 0.3s ease;
}

.历史记录按钮:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

/* 自动更新提示 */
.自动更新提示 {
  position: fixed;
  bottom: 20px;
  right: 20px;
  z-index: 1000;
}

/* 动画效果 */
.卡片动画 {
  animation: 卡片浮动 3s ease-in-out infinite;
}

@keyframes 卡片浮动 {
  0%, 100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-5px);
  }
}

.高亮动画 {
  animation: 高亮闪烁 2s ease-in-out infinite;
}

@keyframes 高亮闪烁 {
  0%, 100% {
    box-shadow: 0 4px 20px rgba(102, 126, 234, 0.3);
  }
  50% {
    box-shadow: 0 8px 30px rgba(102, 126, 234, 0.6);
  }
}

.旋转动画 {
  animation: 旋转 1s linear infinite;
}

@keyframes 旋转 {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.淡入淡出-enter-active,
.淡入淡出-leave-active {
  transition: opacity 0.3s, transform 0.3s;
}

.淡入淡出-enter-from,
.淡入淡出-leave-to {
  opacity: 0;
  transform: translateY(20px);
}

/* 响应式设计 */
@media (max-width: 768px) {
  .排队页面 {
    padding: 15px;
  }
  
  .欢迎信息 {
    font-size: 20px;
  }
  
  .状态网格 {
    grid-template-columns: 1fr;
  }
  
  .排队号码 {
    font-size: 36px;
  }
  
  .叫号号码 {
    font-size: 32px;
  }
  
  .实时叫号内容 {
    flex-direction: column;
    gap: 20px;
  }
  
  .操作按钮区域 {
    flex-direction: column;
    align-items: center;
  }
  
  .退出排队按钮,
  .重新排队按钮,
  .确认已到号按钮 {
    width: 100%;
    max-width: 280px;
  }
  
  .提醒设置内容 {
    flex-direction: column;
    gap: 10px;
  }
}
</style>