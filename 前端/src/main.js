import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import App from './App.vue'
import 路由 from './路由/路由配置'
import  axios from './工具/请求工具'

// 创建Vue应用
const app = createApp(App)

// 使用插件
app.use(ElementPlus)
app.use(路由)

// 全局配置axios
app.config.globalProperties.$axios = axios

// 挂载应用
app.mount('#app')