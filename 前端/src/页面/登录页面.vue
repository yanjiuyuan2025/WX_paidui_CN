<template>
  <div class="登录页面">
    <div class="登录容器">
      <h1 class="系统名称">微信排队系统</h1>
      
      <!-- 微信授权登录 -->
      <div class="微信登录区域">
        <el-button type="primary" size="large" class="微信登录按钮" @click="微信授权登录">
          <el-icon><Wechat /></el-icon>
          微信授权登录
        </el-button>
        <p class="微信登录说明">普通用户请使用微信授权登录</p>
      </div>
      
      <!-- 审核员登录入口 -->
      <div class="审核员登录区域">
        <el-divider>或</el-divider>
        <router-link to="/审核员登录" class="审核员登录链接">
          审核员登录入口
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { Wechat } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

// 微信授权登录
const 微信授权登录 = () => {
  try {
    const appId = import.meta.env.VITE_WECHAT_APP_ID || ''
    // 注意：redirect_uri必须与微信公众号后台配置的授权回调域名一致
    // 在开发环境中，我们可以使用VITE_API_BASE_URL作为后端API地址
    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api'
    const redirectUri = encodeURIComponent(apiBaseUrl + '/user/wechat-auth')
    const scope = 'snsapi_userinfo'
    const state = 'wx_paidui_cn'
    
    const 授权URL = `https://open.weixin.qq.com/connect/oauth2/authorize?appid=${appId}&redirect_uri=${redirectUri}&response_type=code&scope=${scope}&state=${state}#wechat_redirect`
    
    console.log('生成的微信授权URL:', 授权URL)
    
    // 跳转到微信授权页面
    window.location.href = 授权URL
  } catch (错误) {
    ElMessage.error('微信授权登录失败：' + 错误.message)
    console.error('微信授权登录错误:', 错误)
  }
}
</script>

<style scoped>
.登录页面 {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background-color: #f5f7fa;
}

.登录容器 {
  width: 100%;
  max-width: 400px;
  padding: 30px;
  background-color: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  text-align: center;
}

.系统名称 {
  font-size: 24px;
  font-weight: bold;
  color: #303133;
  margin-bottom: 30px;
}

.微信登录区域 {
  margin-bottom: 20px;
}

.微信登录按钮 {
  width: 100%;
  height: 48px;
  font-size: 16px;
  background-color: #07c160;
  border-color: #07c160;
}

.微信登录按钮:hover {
  background-color: #06ad56;
  border-color: #06ad56;
}

.微信登录说明 {
  margin-top: 10px;
  font-size: 14px;
  color: #909399;
}

.审核员登录区域 {
  margin-top: 20px;
}

.审核员登录链接 {
  font-size: 14px;
  color: #409eff;
  text-decoration: none;
}

.审核员登录链接:hover {
  color: #66b1ff;
  text-decoration: underline;
}
</style>