<template>
  <div class="审核员登录页面">
    <div class="背景装饰"></div>
    <div class="登录容器 animate-fade-in">
      <div class="系统标题">
        <div class="logo">
          <el-icon class="icon"><Lock /></el-icon>
        </div>
        <h1 class="系统名称">审核员登录</h1>
        <p class="系统描述">微信排队系统管理后台</p>
      </div>
      
      <el-form :model="登录表单" :rules="登录规则" ref="登录表单引用" label-width="80px" class="登录表单">
        <el-form-item label="用户名" prop="用户名">
          <el-input 
            v-model="登录表单.用户名" 
            placeholder="请输入用户名" 
            autocomplete="off"
            class="form-input"
            :prefix-icon="User"
          ></el-input>
        </el-form-item>
        
        <el-form-item label="密码" prop="密码">
          <el-input 
            v-model="登录表单.密码" 
            type="password" 
            placeholder="请输入密码" 
            autocomplete="off"
            class="form-input"
            :prefix-icon="Lock"
            show-password
          ></el-input>
        </el-form-item>
        
        <el-form-item>
          <el-button 
            type="primary" 
            size="large" 
            class="登录按钮 animate-pulse-on-hover" 
            @click="审核员登录" 
            :loading="登录中"
            :class="{ 'btn-loading': 登录中 }"
          >
            <span v-if="登录中">登录中...</span>
            <span v-else>登录</span>
          </el-button>
          <router-link to="/" class="返回链接 animate-hover">返回首页</router-link>
        </el-form-item>
      </el-form>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Lock, User } from '@element-plus/icons-vue'
import 请求工具 from '../../工具/请求工具'

const 路由 = useRouter()
const 登录表单引用 = ref(null)
const 登录中 = ref(false)

// 登录表单
const 登录表单 = reactive({
  用户名: '',
  密码: ''
})

// 登录规则
const 登录规则 = {
  用户名: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 2, max: 20, message: '用户名长度在 2 到 20 个字符', trigger: 'blur' }
  ],
  密码: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度在 6 到 20 个字符', trigger: 'blur' }
  ]
}

// 审核员登录
const 审核员登录 = async () => {
  try {
    // 表单验证
    await 登录表单引用.value.validate()
    
    登录中.value = true
    
    // 调用登录API
    const 结果 = await 请求工具.post('/user/auditor-login', {
      用户名: 登录表单.用户名,
      密码: 登录表单.密码
    })
    
    if (结果.状态 === '成功') {
      // 保存登录状态
      localStorage.setItem('已登录', 'true')
      localStorage.setItem('是审核员', 'true')
      localStorage.setItem('审核员信息', JSON.stringify(结果.data))
      
      ElMessage.success('登录成功')
      
      // 跳转到审核员管理页面
      路由.push('/审核员页面')
    } else {
      ElMessage.error(结果.消息 || '登录失败')
    }
  } catch (错误) {
    console.error('登录错误:', 错误)
    ElMessage.error('登录失败：' + (错误.message || '请稍后重试'))
  } finally {
    登录中.value = false
  }
}

// 页面加载时的动画效果
onMounted(() => {
  document.querySelector('.登录容器').classList.add('animate-slide-up')
})
</script>

<style scoped>
.审核员登录页面 {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  position: relative;
  overflow: hidden;
}

.背景装饰 {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-image: 
    radial-gradient(circle at 10% 20%, rgba(255, 255, 255, 0.1) 0%, transparent 20%),
    radial-gradient(circle at 90% 80%, rgba(255, 255, 255, 0.1) 0%, transparent 20%);
  z-index: 0;
}

.登录容器 {
  width: 100%;
  max-width: 420px;
  padding: 40px;
  background-color: #fff;
  border-radius: 16px;
  box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.1);
  position: relative;
  z-index: 1;
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.18);
}

.系统标题 {
  text-align: center;
  margin-bottom: 40px;
}

.logo {
  width: 80px;
  height: 80px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 50%;
  display: flex;
  justify-content: center;
  align-items: center;
  margin: 0 auto 20px;
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
}

.icon {
  font-size: 40px;
  color: white;
}

.系统名称 {
  font-size: 28px;
  font-weight: bold;
  color: #303133;
  margin-bottom: 10px;
  background: linear-gradient(135deg, #667eea, #764ba2);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.系统描述 {
  font-size: 14px;
  color: #606266;
  margin-top: 5px;
}

.登录表单 {
  margin-top: 20px;
}

.form-input {
  transition: all 0.3s ease;
}

.form-input:focus-within {
  box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.2);
}

.登录按钮 {
  width: 100%;
  height: 48px;
  font-size: 16px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  color: white;
  border-radius: 8px;
  transition: all 0.3s ease;
  font-weight: 600;
}

.登录按钮:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
  background: linear-gradient(135deg, #5a67d8 0%, #6b46c1 100%);
}

.btn-loading {
  transform: scale(0.95);
}

.返回链接 {
  display: block;
  text-align: center;
  margin-top: 20px;
  font-size: 14px;
  color: #667eea;
  text-decoration: none;
  transition: all 0.3s ease;
}

.返回链接:hover {
  color: #764ba2;
  transform: translateX(3px);
}

/* 动画效果 */
.animate-fade-in {
  animation: fadeIn 0.6s ease-in-out;
}

.animate-slide-up {
  animation: slideUp 0.6s ease-out;
}

.animate-pulse-on-hover:hover {
  animation: pulse 1.5s infinite;
}

.animate-hover {
  transition: all 0.3s ease;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes slideUp {
  from {
    transform: translateY(30px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

@keyframes pulse {
  0% {
    box-shadow: 0 0 0 0 rgba(102, 126, 234, 0.4);
  }
  70% {
    box-shadow: 0 0 0 10px rgba(102, 126, 234, 0);
  }
  100% {
    box-shadow: 0 0 0 0 rgba(102, 126, 234, 0);
  }
}

/* 响应式设计 */
@media (max-width: 768px) {
  .登录容器 {
    margin: 20px;
    padding: 30px 20px;
    max-width: calc(100% - 40px);
  }
  
  .系统名称 {
    font-size: 24px;
  }
  
  .logo {
    width: 60px;
    height: 60px;
  }
  
  .icon {
    font-size: 30px;
  }
}

@media (max-width: 480px) {
  .登录容器 {
    padding: 25px 15px;
  }
  
  .登录按钮 {
    height: 44px;
    font-size: 15px;
  }
}
</style>