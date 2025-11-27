import { createRouter, createWebHistory } from 'vue-router'

// 路由配置
const 路由配置 = [
  {
    path: '/',
    name: '首页',
    redirect: '/登录'
  },
  {
    path: '/登录',
    name: '登录',
    component: () => import('../页面/登录页面.vue')
  },
  {
    path: '/审核员登录',
    name: '审核员登录',
    component: () => import('../页面/审核员/审核员登录页面.vue')
  },
  {
    path: '/排队页面',
    name: '排队页面',
    component: () => import('../页面/普通用户/排队页面.vue'),
    meta: { 需要登录: true }
  },
  {
    path: '/审核员页面',
    name: '审核员页面',
    component: () => import('../页面/审核员/审核员管理页面.vue'),
    meta: { 需要登录: true, 需要审核员权限: true }
  }
]

// 创建路由实例
const 路由 = createRouter({
  history: createWebHistory(),
  routes: 路由配置
})

// 路由守卫
路由.beforeEach((to, from, next) => {
  // 检查是否需要登录
  if (to.meta.需要登录) {
    // 这里需要替换为实际的登录检查逻辑
    const 已登录 = localStorage.getItem('已登录') === 'true'
    if (已登录) {
      // 检查是否需要审核员权限
      if (to.meta.需要审核员权限) {
        const 是审核员 = localStorage.getItem('是审核员') === 'true'
        if (是审核员) {
          next()
        } else {
          next('/排队页面')
        }
      } else {
        next()
      }
    } else {
      next('/登录')
    }
  } else {
    next()
  }
})

export default 路由