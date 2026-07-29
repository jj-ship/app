const DIM_NAMES = {
  anxiety: { name: '焦虑恐惧', icon: '😰' },
  social: { name: '社交回避', icon: '😶' },
  burnout: { name: '学业倦怠', icon: '😴' },
  family: { name: '家庭因素', icon: '🏠' },
  efficacy: { name: '自我效能', icon: '💪' }
}

const LEVEL_MAP = {
  low: { emoji: '🏆', title: '整体状态良好' },
  medium: { emoji: '⚠️', title: '建议关注' },
  high: { emoji: '🆘', title: '需要帮助' }
}

Page({
  data: {
    result: {},
    levelInfo: {},
    dimList: []
  },

  onLoad(options) {
    if (options.data) {
      try {
        const result = JSON.parse(decodeURIComponent(options.data))
        this.setResult(result)
      } catch (e) {
        wx.showToast({ title: '数据解析失败', icon: 'none' })
        setTimeout(() => { wx.navigateBack() }, 1500)
      }
    }
  },

  setResult(result) {
    const levelInfo = LEVEL_MAP[result.level] || LEVEL_MAP.medium
    const dimList = []
    const dimensions = result.dimensions || {}

    for (const [key, info] of Object.entries(DIM_NAMES)) {
      dimList.push({
        key,
        name: info.name,
        icon: info.icon,
        score: dimensions[key] || 0,
        tip: this.getDimTip(key, dimensions[key] || 0)
      })
    }

    this.setData({ result, levelInfo, dimList })

    setTimeout(() => {
      this.drawRadarChart(dimensions)
    }, 300)
  },

  getDimTip(key, score) {
    if (score >= 70) {
      const tips = {
        anxiety: '焦虑水平较高，可能需要放松练习',
        social: '社交回避明显，建议逐步增加社交互动',
        burnout: '学业倦怠严重，关注学习动机重建',
        family: '家庭关系影响较大，尝试改善沟通',
        efficacy: '自我效能感较低，多肯定自己的小进步'
      }
      return tips[key] || '该维度得分偏高，值得关注'
    }
    if (score >= 40) {
      return '该维度处于中等水平，建议适当关注'
    }
    return '该维度状态良好'
  },

  drawRadarChart(dimensions) {
    const dimKeys = ['anxiety', 'social', 'burnout', 'family', 'efficacy']
    const dimLabels = ['焦虑恐惧', '社交回避', '学业倦怠', '家庭因素', '自我效能']
    const count = dimKeys.length
    const angle = (2 * Math.PI) / count
    const startAngle = -Math.PI / 2

    const ctx = wx.createCanvasContext('radarCanvas')
    const canvasWidth = 500
    const canvasHeight = 500
    const centerX = canvasWidth / 2
    const centerY = canvasHeight / 2
    const maxRadius = 160

    for (let level = 1; level <= 5; level++) {
      const r = (maxRadius / 5) * level
      ctx.beginPath()
      for (let i = 0; i < count; i++) {
        const a = startAngle + angle * i
        const x = centerX + r * Math.cos(a)
        const y = centerY + r * Math.sin(a)
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.closePath()
      ctx.setStrokeStyle(level === 5 ? '#E0C4B5' : '#F0E0D6')
      ctx.setLineWidth(1)
      ctx.stroke()
    }

    for (let i = 0; i < count; i++) {
      const a = startAngle + angle * i
      const x = centerX + maxRadius * Math.cos(a)
      const y = centerY + maxRadius * Math.sin(a)
      ctx.beginPath()
      ctx.moveTo(centerX, centerY)
      ctx.lineTo(x, y)
      ctx.setStrokeStyle('#E0C4B5')
      ctx.setLineWidth(1)
      ctx.stroke()
    }

    ctx.beginPath()
    for (let i = 0; i < count; i++) {
      const key = dimKeys[i]
      const value = dimensions[key] || 0
      const r = (value / 100) * maxRadius
      const a = startAngle + angle * i
      const x = centerX + r * Math.cos(a)
      const y = centerY + r * Math.sin(a)
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.closePath()
    ctx.setFillStyle('rgba(255, 140, 105, 0.3)')
    ctx.fill()
    ctx.setStrokeStyle('#FF8C69')
    ctx.setLineWidth(2)
    ctx.stroke()

    for (let i = 0; i < count; i++) {
      const key = dimKeys[i]
      const value = dimensions[key] || 0
      const r = (value / 100) * maxRadius
      const a = startAngle + angle * i
      const x = centerX + r * Math.cos(a)
      const y = centerY + r * Math.sin(a)
      ctx.beginPath()
      ctx.arc(x, y, 5, 0, 2 * Math.PI)
      ctx.setFillStyle('#FF8C69')
      ctx.fill()
    }

    ctx.setFontSize(12)
    ctx.setFillStyle('#555555')
    ctx.setTextAlign('center')
    ctx.setTextBaseline('middle')
    for (let i = 0; i < count; i++) {
      const a = startAngle + angle * i
      const labelR = maxRadius + 36
      const x = centerX + labelR * Math.cos(a)
      const y = centerY + labelR * Math.sin(a)
      ctx.fillText(dimLabels[i] || '', x, y)
    }

    ctx.draw()
  }
})
