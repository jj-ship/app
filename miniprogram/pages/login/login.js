const app = getApp()

Page({
  data: {},

  handleLogin() {
    wx.getUserProfile({
      desc: '用于完善用户资料',
      success: (res) => {
        const userInfo = res.userInfo
        // 模拟登录，生成token
        const token = 'token_' + Date.now() + '_' + Math.random().toString(36).slice(2)

        // 存储登录信息
        wx.setStorageSync('token', token)
        wx.setStorageSync('userInfo', userInfo)

        // 更新全局数据
        app.globalData.token = token
        app.globalData.userInfo = userInfo
        app.globalData.isLoggedIn = true

        wx.showToast({
          title: '登录成功',
          icon: 'success',
          duration: 1500
        })

        // 延迟返回上一页
        setTimeout(() => {
          const pages = getCurrentPages()
          if (pages.length > 1) {
            wx.navigateBack()
          } else {
            wx.switchTab({ url: '/pages/index/index' })
          }
        }, 1500)
      },
      fail: (err) => {
        // 用户拒绝授权时，使用默认信息
        if (err.errMsg && err.errMsg.indexOf('deny') > -1) {
          wx.showModal({
            title: '提示',
            content: '不授权也能使用基本功能，但部分个性化功能可能受限。是否继续？',
            confirmText: '继续使用',
            cancelText: '重新授权',
            success: (modalRes) => {
              if (modalRes.confirm) {
                this.simulateLogin()
              }
            }
          })
        } else {
          // 其他错误使用默认登录
          this.simulateLogin()
        }
      }
    })
  },

  simulateLogin() {
    const token = 'token_' + Date.now() + '_' + Math.random().toString(36).slice(2)
    const userInfo = {
      nickName: '心桥用户',
      avatarUrl: ''
    }

    wx.setStorageSync('token', token)
    wx.setStorageSync('userInfo', userInfo)

    app.globalData.token = token
    app.globalData.userInfo = userInfo
    app.globalData.isLoggedIn = true

    wx.showToast({
      title: '已登录',
      icon: 'success',
      duration: 1500
    })

    setTimeout(() => {
      const pages = getCurrentPages()
      if (pages.length > 1) {
        wx.navigateBack()
      } else {
        wx.switchTab({ url: '/pages/index/index' })
      }
    }, 1500)
  },

  handleGuest() {
    // 访客模式
    wx.showToast({ title: '已进入访客模式', icon: 'none', duration: 1500 })
    setTimeout(() => {
      const pages = getCurrentPages()
      if (pages.length > 1) {
        wx.navigateBack()
      } else {
        wx.switchTab({ url: '/pages/index/index' })
      }
    }, 1500)
  },

  showPrivacy() {
    wx.showModal({
      title: '隐私政策',
      content: '心桥非常重视你的隐私和个人信息安全。我们承诺：\n\n1. 你的测评数据仅用于生成个人评估报告\n2. 未经你的同意，我们不会将你的数据分享给第三方\n3. 你可以在设置中随时删除你的数据\n4. 所有数据传输都采用加密方式\n\n如有任何隐私方面的疑问，请联系我们。',
      showCancel: false,
      confirmText: '我知道了'
    })
  }
})
