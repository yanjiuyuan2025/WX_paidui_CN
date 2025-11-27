<template>
  <div class="审核员页面">
    <!-- 顶部栏 -->
    <div class="顶部栏">
      <h2 class="欢迎信息">欢迎，{{ 审核员姓名 || '审核员' }}</h2>
      <div class="顶部按钮">
        <el-button type="text" @click="手动同步" class="同步按钮">
          <el-icon><Refresh /></el-icon>
          数据同步
        </el-button>
        <el-button type="text" @click="退出登录" class="退出按钮">
          <el-icon><SwitchButton /></el-icon>
          退出登录
        </el-button>
      </div>
    </div>
    
    <!-- 主要内容 -->
    <div class="主要内容">
      <!-- 选择区域 -->
      <div class="选择区域">
        <el-card shadow="hover">
          <div class="选择行">
            <!-- 校区选择 -->
            <div class="选择项">
              <el-form-item label="校区">
                <el-select v-model="选择的校区" placeholder="请选择校区" class="选择框">
                  <el-option
                    v-for="校区 in 校区列表"
                    :key="校区"
                    :label="校区"
                    :value="校区"
                    @click="获取队列列表"
                  />
                </el-select>
              </el-form-item>
            </div>
            
            <!-- 服务类型选择 -->
            <div class="选择项">
              <el-form-item label="服务类型">
                <el-select v-model="选择的服务类型" placeholder="请选择服务类型" class="选择框">
                  <el-option
                    v-for="服务 in 服务类型列表"
                    :key="服务"
                    :label="服务"
                    :value="服务"
                    @click="获取队列列表"
                  />
                </el-select>
              </el-form-item>
            </div>
          </div>
        </el-card>
      </div>
      
      <!-- 今日统计概览 -->
      <div class="统计区域">
        <el-card shadow="hover">
          <h3 class="卡片标题">今日统计概览</h3>
          <div class="统计项容器">
            <div class="统计项">
              <div class="统计值">{{ 今日统计.排队人数 }}</div>
              <div class="统计标签">今日排队人数</div>
            </div>
            <div class="统计项">
              <div class="统计值">{{ 今日统计.叫号人数 }}</div>
              <div class="统计标签">今日叫号人数</div>
            </div>
            <div class="统计项">
              <div class="统计值">{{ 今日统计.完成人数 }}</div>
              <div class="统计标签">今日完成人数</div>
            </div>
            <div class="统计项">
              <div class="统计值">{{ 今日统计.过号人数 }}</div>
              <div class="统计标签">今日过号人数</div>
            </div>
            <div class="统计项">
              <div class="统计值">{{ 今日统计.退出人数 }}</div>
              <div class="统计标签">今日退出人数</div>
            </div>
          </div>
        </el-card>
      </div>
      
      <!-- 队列列表 -->
      <div class="队列区域">
        <el-card shadow="hover">
          <div class="卡片标题行">
            <h3 class="卡片标题">队列列表</h3>
            <el-button type="primary" @click="叫号" :disabled="!选择的校区 || !选择的服务类型">
              <el-icon><Bell /></el-icon>
              叫号
            </el-button>
          </div>
          <el-table :data="队列列表" stripe class="队列表格">
            <el-table-column prop="昵称" label="用户昵称" width="150" />
            <el-table-column prop="排队号码" label="排队号码" width="100" />
            <el-table-column prop="状态" label="状态" width="120">
              <template #default="scope">
                <el-tag :type="获取状态类型(scope.row.状态)">{{ scope.row.状态 }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="创建时间" label="排队时间" width="180" />
            <el-table-column prop="审核员" label="审核员" width="120" />
            <el-table-column prop="操作" label="操作" width="200" fixed="right">
              <template #default="scope">
                <div class="操作按钮组">
                  <!-- 叫号中状态：完成/过号 -->
                  <template v-if="scope.row.状态 === '叫号中'">
                    <el-button type="success" size="small" @click="完成办理(scope.row)">
                      完成
                    </el-button>
                    <el-button type="warning" size="small" @click="过号处理(scope.row)">
                      过号
                    </el-button>
                  </template>
                  
                  <!-- 其他状态：无操作按钮 -->
                  <template v-else>
                    <el-button type="info" size="small" disabled>
                      无操作
                    </el-button>
                  </template>
                </div>
              </template>
            </el-table-column>
          </el-table>
          
          <!-- 分页 -->
          <div class="分页区域">
            <el-pagination
              v-model:current-page="当前页码"
              v-model:page-size="每页条数"
              :page-sizes="[10, 20, 50, 100]"
              layout="total, sizes, prev, pager, next, jumper"
              :total="队列总数"
              @size-change="获取队列列表"
              @current-change="获取队列列表"
            />
          </div>
        </el-card>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Refresh, SwitchButton, Bell } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import 请求工具 from '../../工具/请求工具'

// 响应式数据
const 审核员姓名 = ref('')
const 校区列表 = ref([])
const 服务类型列表 = ref([])
const 选择的校区 = ref('')
const 选择的服务类型 = ref('')
const 当前页码 = ref(1)
const 每页条数 = ref(10)
const 队列总数 = ref(0)
const 队列列表 = ref([])

// 今日统计数据
const 今日统计 = ref({
  排队人数: 0,
  叫号人数: 0,
  完成人数: 0,
  过号人数: 0,
  退出人数: 0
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

// 手动同步数据
const 手动同步 = async () => {
  try {
    const 结果 = await 请求工具.post('/config/sync')
    if (结果.状态 === '成功') {
      ElMessage.success('数据同步成功')
      // 重新获取配置数据
      await 获取配置数据()
      // 重新获取队列列表
      await 获取队列列表()
    }
  } catch (错误) {
    ElMessage.error('数据同步失败：' + 错误.message)
  }
}

// 退出登录
const 退出登录 = () => {
  // 清除登录状态
  localStorage.removeItem('已登录')
  localStorage.removeItem('是审核员')
  localStorage.removeItem('审核员信息')
  // 跳转到登录页面
  window.location.href = '/登录'
}

// 获取队列列表
const 获取队列列表 = async () => {
  try {
    // 调用API获取队列列表
    const 结果 = await 请求工具.get('/queue/list', {
      params: {
        校区: 选择的校区.value,
        服务类型: 选择的服务类型.value,
        页码: 当前页码.value,
        每页条数: 每页条数.value
      }
    })
    
    if (结果.状态 === '成功') {
      队列列表.value = 结果.data.列表 || []
      队列总数.value = 结果.data.总数 || 0
      // 更新统计数据
      更新统计数据()
    }
  } catch (错误) {
    ElMessage.error('获取队列列表失败：' + 错误.message)
  }
}

// 更新统计数据
const 更新统计数据 = () => {
  // 计算今日统计数据
  const 排队人数 = 队列列表.value.filter(item => item.状态 === '排队中').length
  const 叫号人数 = 队列列表.value.filter(item => item.状态 === '叫号中').length
  const 完成人数 = 队列列表.value.filter(item => item.状态 === '已完成').length
  const 过号人数 = 队列列表.value.filter(item => item.状态 === '过号').length
  const 退出人数 = 队列列表.value.filter(item => item.状态 === '已退出').length
  
  今日统计.value = {
    排队人数,
    叫号人数,
    完成人数,
    过号人数,
    退出人数
  }
}

// 叫号
const 叫号 = async () => {
  try {
    // 调用API叫号
    const 结果 = await 请求工具.post('/queue/next', {
      校区: 选择的校区.value,
      服务类型: 选择的服务类型.value,
      审核员: 审核员姓名.value
    })
    
    if (结果.状态 === '成功') {
      ElMessage.success(`已叫号：${结果.data.昵称}（${结果.data.排队号码}号）`)
      // 重新获取队列列表
      await 获取队列列表()
    }
  } catch (错误) {
    ElMessage.error('叫号失败：' + 错误.message)
  }
}

// 完成办理
const 完成办理 = async (row) => {
  try {
    // 调用API完成办理
    const 结果 = await 请求工具.post('/queue/complete', {
      记录编号: row.记录编号,
      审核员: 审核员姓名.value
    })
    
    if (结果.状态 === '成功') {
      ElMessage.success(`已完成：${row.昵称}（${row.排队号码}号）`)
      // 重新获取队列列表
      await 获取队列列表()
    }
  } catch (错误) {
    ElMessage.error('完成办理失败：' + 错误.message)
  }
}

// 过号处理
const 过号处理 = async (row) => {
  try {
    // 调用API过号处理
    const 结果 = await 请求工具.post('/queue/skip', {
      记录编号: row.记录编号,
      审核员: 审核员姓名.value
    })
    
    if (结果.状态 === '成功') {
      ElMessage.success(`已过号：${row.用户昵称}（${row.排队号码}号）`)
      // 如果有下一个用户，显示下一个用户信息
      if (结果.data.下一个用户) {
        ElMessage.success(`已叫下一位：${结果.data.下一个用户.昵称}（${结果.data.下一个用户.排队号码}号）`)
      }
      // 重新获取队列列表
      await 获取队列列表()
    }
  } catch (错误) {
    ElMessage.error('过号处理失败：' + 错误.message)
  }
}

// 页面加载时获取数据
onMounted(async () => {
  // 从本地存储获取审核员信息
  const 审核员信息 = localStorage.getItem('审核员信息')
  if (审核员信息) {
    const 审核员 = JSON.parse(审核员信息)
    审核员姓名.value = 审核员.用户名
  }
  
  // 获取配置数据
  await 获取配置数据()
  
  // 默认选择第一个校区和服务类型
  if (校区列表.value.length > 0) {
    选择的校区.value = 校区列表.value[0]
  }
  if (服务类型列表.value.length > 0) {
    选择的服务类型.value = 服务类型列表.value[0]
  }
  
  // 获取队列列表
  await 获取队列列表()
})
</script>

<style scoped>
.审核员页面 {
  padding: 20px;
  background-color: #f5f7fa;
  min-height: 100vh;
}

.顶部栏 {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.欢迎信息 {
  font-size: 20px;
  font-weight: bold;
  color: #303133;
  margin: 0;
}

.顶部按钮 {
  display: flex;
  gap: 10px;
}

.同步按钮 {
  color: #409eff;
}

.退出按钮 {
  color: #f56c6c;
}

.主要内容 {
  max-width: 1200px;
  margin: 0 auto;
}

.选择区域 {
  margin-bottom: 20px;
}

.选择行 {
  display: flex;
  gap: 20px;
  flex-wrap: wrap;
}

.选择项 {
  flex: 1;
  min-width: 200px;
}

.选择框 {
  width: 100%;
}

.统计区域 {
  margin-bottom: 20px;
}

.卡片标题 {
  font-size: 18px;
  font-weight: bold;
  color: #303133;
  margin: 0;
}

.卡片标题行 {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.统计项容器 {
  display: flex;
  gap: 20px;
  flex-wrap: wrap;
}

.统计项 {
  flex: 1;
  min-width: 150px;
  text-align: center;
  padding: 20px 15px;
  background-color: #ffffff;
  border-radius: 12px;
  border: 1px solid #ebeef5;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
  transition: all 0.3s ease;
  cursor: pointer;
}

.统计项:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 16px 0 rgba(0, 0, 0, 0.1);
  border-color: #409eff;
}

.统计值 {
  font-size: 28px;
  font-weight: bold;
  color: #409eff;
  margin-bottom: 8px;
  transition: all 0.3s ease;
}

.统计项:hover .统计值 {
  color: #66b1ff;
}

.统计标签 {
  font-size: 14px;
  color: #606266;
  font-weight: 500;
}

.队列区域 {
  margin-bottom: 20px;
}

.队列表格 {
  margin-bottom: 20px;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
}

.队列表格 :deep(.el-table__header-wrapper) {
  background-color: #fafafa;
}

.队列表格 :deep(.el-table__header-wrapper th) {
  font-weight: bold;
  color: #303133;
  background-color: #fafafa;
}

.队列表格 :deep(.el-table__body-wrapper tr) {
  transition: all 0.3s ease;
}

.队列表格 :deep(.el-table__body-wrapper tr:hover) {
  background-color: #f5f7fa;
}

.队列表格 :deep(.el-table__body-wrapper tr.el-table__row--striped) {
  background-color: #fafafa;
}

.队列表格 :deep(.el-table__body-wrapper tr.el-table__row--striped:hover) {
  background-color: #f0f2f5;
}

.操作按钮组 {
  display: flex;
  gap: 8px;
}

.分页区域 {
  text-align: right;
  padding: 15px;
  background-color: #fafafa;
  border-radius: 0 0 8px 8px;
}

.分页区域 :deep(.el-pagination) {
  margin: 0;
}
</style>