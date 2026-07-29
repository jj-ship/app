const app = getApp()

Page({
  data: {
    isLoggedIn: false,
    userInfo: {},
    totalCount: 0
  },

  onShow() {
    this.setData({
      isLoggedIn: app.globalData.isLoggedIn,
      userInfo: app.globalData.userInfo || {}
    })
    this.fetchStats()
  },

  fetchStats() {
    app.request({ url: '/assess/history', needAuth: false })
      .then(res => {
        if (res && res.list) {
          this.setData({ totalCount: res.list.length })
        }
      })
      .catch(() => {})
  },

  goLogin() {
    if (!this.data.isLoggedIn) {
      wx.navigateTo({ url: '/pages/login/login' })
    }
  },

  goHistory() {
    wx.switchTab({ url: '/pages/history/history' })
  },

  handleLogout() {
    wx.showModal({
      title: '提示',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          app.globalData.isLoggedIn = false
          app.globalData.userInfo = null
          app.globalData.token = null
          wx.removeStorageSync('token')
          wx.removeStorageSync('userInfo')
          this.setData({
            isLoggedIn: false,
            userInfo: {},
            totalCount: 0
          })
          wx.showToast({ title: '已退出', icon: 'none' })
        }
      }
    })
  },

  goAbout() {
    wx.showModal({
      title: '关于心桥',
      content: '心桥是一款专为青少年设计的心理健康测评工具。我们希望通过科学的方式，帮助你更好地了解自己的心理状态。\n\n你的心理健康很重要，我们与你同在。\n\n💛 让每个孩子都被看见',
      showCancel: false,
      confirmText: '我知道了'
    })
  },

  goFeedback() {
    wx.showModal({
      title: '意见反馈',
      content: '感谢你使用心桥！\n\n如有任何建议或问题，欢迎发送邮件至：feedback@heartbridge.cn\n\n你的每一条反馈都在帮助我们变得更好 🌸',
      showCancel: false,
      confirmText: '好的'
    })
  }
})
