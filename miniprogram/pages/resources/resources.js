const app = getApp()

Page({
  data: {
    categories: [
      { label: '全部', value: '' },
      { label: '焦虑应对', value: 'anxiety' },
      { label: '社交成长', value: 'social' },
      { label: '学习动力', value: 'study' },
      { label: '家庭沟通', value: 'family' },
      { label: '自信培养', value: 'confidence' }
    ],
    activeCategory: '',
    list: [],
    loading: true
  },

  onShow() {
    this.fetchResources()
  },

  fetchResources() {
    this.setData({ loading: true })
    const { activeCategory } = this.data
    const params = {}
    if (activeCategory) {
      params.category = activeCategory
    }

    app.request({ url: '/resources', data: params })
      .then(res => {
        if (res && res.list && res.list.length > 0) {
          this.setData({ list: res.list, loading: false })
        } else {
          // 如果后端返回空或失败，使用本地数据
          this.useLocalData()
        }
      })
      .catch(() => {
        this.useLocalData()
      })
  },

  useLocalData() {
    const allData = [
      { id: 1, title: '当焦虑来临时：5个快速平复情绪的方法', summary: '学会在面对焦虑时进行深呼吸和正念练习，快速让自己平静下来。', category: 'anxiety', category_name: '焦虑应对', view_count: 1280 },
      { id: 2, title: '认识焦虑：这不是你的错', summary: '了解焦虑的生理和心理机制，学会接纳自己的情绪反应。', category: 'anxiety', category_name: '焦虑应对', view_count: 956 },
      { id: 3, title: '考试焦虑应对指南', summary: '考试前的紧张是正常的，学会将压力转化为动力。', category: 'anxiety', category_name: '焦虑应对', view_count: 2341 },
      { id: 4, title: '社交恐惧？从微笑开始', summary: '逐步克服社交困扰，从简单的日常互动开始建立自信。', category: 'social', category_name: '社交成长', view_count: 1567 },
      { id: 5, title: '如何在新环境中交到朋友', summary: '实用的社交技巧，帮助你在学校建立健康的人际圈。', category: 'social', category_name: '社交成长', view_count: 2103 },
      { id: 6, title: '被孤立了怎么办', summary: '面对校园中的社交困境，学会保护自己并寻求支持。', category: 'social', category_name: '社交成长', view_count: 1876 },
      { id: 7, title: '找回学习的乐趣', summary: '当学习变成负担，如何重新发现知识带来的成就感。', category: 'study', category_name: '学习动力', view_count: 1432 },
      { id: 8, title: '高效学习时间管理法', summary: '合理安排学习与休息，告别拖延和倦怠。', category: 'study', category_name: '学习动力', view_count: 2890 },
      { id: 9, title: '不想上学不是你的错', summary: '理解学业倦怠的根源，找到适合自己的学习节奏。', category: 'study', category_name: '学习动力', view_count: 3215 },
      { id: 10, title: '和父母沟通的三个技巧', summary: '学会表达自己的感受，让父母更好地理解你。', category: 'family', category_name: '家庭沟通', view_count: 1678 },
      { id: 11, title: '当父母不理解我时', summary: '如何在家庭冲突中保持冷静，寻找双方都能接受的解决方案。', category: 'family', category_name: '家庭沟通', view_count: 1987 },
      { id: 12, title: '家庭期望与自我价值的平衡', summary: '在满足父母期望的同时，找到属于自己的成长路径。', category: 'family', category_name: '家庭沟通', view_count: 1345 },
      { id: 13, title: '建立自信的日常练习', summary: '每天做一个小练习，慢慢培养对自己的信任和肯定。', category: 'confidence', category_name: '自信培养', view_count: 2456 },
      { id: 14, title: '接受不完美的自己', summary: '没有人是完美的，学会欣赏自己的独特之处。', category: 'confidence', category_name: '自信培养', view_count: 3120 },
      { id: 15, title: '发现你的优势清单', summary: '列出你擅长的事，重新认识自己的能力和潜力。', category: 'confidence', category_name: '自信培养', view_count: 1789 },
      { id: 16, title: '青少年心理健康小贴士', summary: '每个人都应该了解的心理健康基础知识。', category: '', category_name: '综合', view_count: 4567 }
    ]

    const { activeCategory } = this.data
    const filtered = activeCategory
      ? allData.filter(item => item.category === activeCategory)
      : allData

    this.setData({ list: filtered, loading: false })
  },

  switchCategory(e) {
    const value = e.currentTarget.dataset.value
    this.setData({ activeCategory: value }, () => {
      this.fetchResources()
    })
  },

  goDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/resource/detail?id=${id}` })
  }
})
