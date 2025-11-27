import axios from 'axios'

// 创建axios实例
const 实例 = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// 请求拦截器
实例.interceptors.request.use(
  配置 => {
    // 可以在这里添加token等认证信息
    const token = localStorage.getItem('token')
    if (token) {
      配置.headers.Authorization = `Bearer ${token}`
    }
    return 配置
  },
  错误 => {
    return Promise.reject(错误)
  }
)

// 响应拦截器
实例.interceptors.response.use(
  响应 => {
    // 统一处理响应数据
    const 数据 = 响应.data
    if (数据.状态 === '成功') {
      return 数据
    } else {
      return Promise.reject(new Error(数据.消息 || '请求失败'))
    }
  },
  错误 => {
    // 统一处理错误
    console.error('API请求错误：', 错误)
    return Promise.reject(错误)
  }
)

export default 实例