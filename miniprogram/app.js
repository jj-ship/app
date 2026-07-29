// 心桥 - 青少年心理测评小程序
App({
  globalData: {
    userInfo: null,
    token: null,
    baseUrl: 'https://your-api-domain.com/api',  // 替换为实际API地址
    isLoggedIn: false
  },

  onLaunch() {
    // 检查登录状态
    const token = wx.getStorageSync('token')
    const userInfo = wx.getStorageSync('userInfo')
    if (token && userInfo) {
      this.globalData.token = token
      this.globalData.userInfo = userInfo
      this.globalData.isLoggedIn = true
    }
  },

  // 封装请求
  request(options) {
    const { url, method = 'GET', data = {}, needAuth = true } = options
    const header = { 'Content-Type': 'application/json' }
    if (needAuth && this.globalData.token) {
      header['Authorization'] = `Bearer ${this.globalData.token}`
    }
    return new Promise((resolve, reject) => {
      wx.request({
        url: this.globalData.baseUrl + url,
        method,
        data,
        header,
        success: (res) => {
          if (res.statusCode === 200) {
            resolve(res.data)
          } else if (res.statusCode === 401) {
            this.globalData.isLoggedIn = false
            wx.removeStorageSync('token')
            wx.navigateTo({ url: '/pages/login/login' })
            reject(res.data)
          } else {
            reject(res.data)
          }
        },
        fail: reject
      })
    })
  },

  // 检查登录
  checkLogin() {
    if (!this.globalData.isLoggedIn) {
      wx.navigateTo({ url: '/pages/login/login' })
      return false
    }
    return true
  }
})
