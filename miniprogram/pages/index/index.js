const app = getApp()

Page({
  data: {},

  onLoad() {},

  onShow() {},

  startAssess() {
    if (app.checkLogin()) {
      wx.navigateTo({ url: '/pages/assess/assess' })
    }
  },

  goHistory() {
    wx.switchTab({ url: '/pages/history/history' })
  },

  goResources() {
    wx.switchTab({ url: '/pages/resources/resources' })
  }
})
