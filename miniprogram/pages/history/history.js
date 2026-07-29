const app = getApp()

const LEVEL_TEXT = {
  low: '良好',
  medium: '需关注',
  high: '需帮助'
}

const DIM_LABELS = {
  anxiety: { label: '焦虑', key: 'anxiety' },
  social: { label: '社交', key: 'social' },
  burnout: { label: '倦怠', key: 'burnout' },
  family: { label: '家庭', key: 'family' },
  efficacy: { label: '效能', key: 'efficacy' }
}

Page({
  data: {
    list: [],
    loading: true
  },

  onShow() {
    this.fetchHistory()
  },

  fetchHistory() {
    this.setData({ loading: true })
    app.request({ url: '/assess/history' })
      .then(res => {
        if (res && res.list && res.list.length > 0) {
          const list = res.list.map(item => ({
            ...item,
            date: this.formatDate(item.created_at),
            levelText: LEVEL_TEXT[item.level] || '需关注',
            miniScores: this.buildMiniScores(item.dimensions || {})
          }))
          this.setData({ list, loading: false })
        } else {
          this.setData({ list: [], loading: false })
        }
      })
      .catch(() => {
        this.setData({ list: [], loading: false })
      })
  },

  buildMiniScores(dimensions) {
    return Object.values(DIM_LABELS).map(d => ({
      ...d,
      value: dimensions[d.key] || 0
    }))
  },

  formatDate(dateStr) {
    if (!dateStr) return ''
    const d = new Date(dateStr)
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    const hour = String(d.getHours()).padStart(2, '0')
    const min = String(d.getMinutes()).padStart(2, '0')
    return `${year}-${month}-${day} ${hour}:${min}`
  },

  goDetail(e) {
    const item = e.currentTarget.dataset.item
    const encoded = encodeURIComponent(JSON.stringify(item))
    wx.navigateTo({ url: `/pages/history/detail?data=${encoded}` })
  },

  goAssess() {
    wx.navigateTo({ url: '/pages/assess/assess' })
  }
})
