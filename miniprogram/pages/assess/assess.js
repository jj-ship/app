const app = getApp()

// 本地备用题目数据
const FALLBACK_QUESTIONS = [
  { question_id: 1, question: '想到要去学校时，我会感到紧张或害怕', dimension: '焦虑恐惧' },
  { question_id: 2, question: '早晨醒来想到要上学，我感到情绪低落', dimension: '学业倦怠' },
  { question_id: 3, question: '我担心在学校被人评价或议论', dimension: '社交回避' },
  { question_id: 4, question: '和同学交往时，我感到不自在', dimension: '社交回避' },
  { question_id: 5, question: '我觉得学习内容对我来说太难了', dimension: '自我效能' },
  { question_id: 6, question: '我对完成作业和考试没有信心', dimension: '自我效能' },
  { question_id: 7, question: '在学校时，我的心跳会莫名加快', dimension: '焦虑恐惧' },
  { question_id: 8, question: '我尽量避开集体活动和社交场合', dimension: '社交回避' },
  { question_id: 9, question: '我经常找理由不去上学', dimension: '学业倦怠' },
  { question_id: 10, question: '家里的事情让我无法专心学习', dimension: '家庭因素' },
  { question_id: 11, question: '父母对我期望太高，让我压力很大', dimension: '家庭因素' },
  { question_id: 12, question: '我觉得自己不够好，比不上其他人', dimension: '自我效能' },
  { question_id: 13, question: '想到要在课堂上回答问题，我会紧张', dimension: '焦虑恐惧' },
  { question_id: 14, question: '我感到没有人真正理解我', dimension: '社交回避' },
  { question_id: 15, question: '我对任何与学习有关的事都感到厌烦', dimension: '学业倦怠' },
  { question_id: 16, question: '家庭关系紧张让我难以集中精力', dimension: '家庭因素' },
  { question_id: 17, question: '遇到困难时，我相信自己能找到解决办法', dimension: '自我效能' },
  { question_id: 18, question: '在人多的地方我会感到不安', dimension: '焦虑恐惧' },
  { question_id: 19, question: '我觉得上学完全没有意义', dimension: '学业倦怠' },
  { question_id: 20, question: '我喜欢和朋友分享我的感受', dimension: '社交回避' },
  { question_id: 21, question: '一想到考试我就辗转难眠', dimension: '焦虑恐惧' },
  { question_id: 22, question: '我家里的氛围让我感到压抑', dimension: '家庭因素' },
  { question_id: 23, question: '我相信我有能力学好功课', dimension: '自我效能' },
  { question_id: 24, question: '我会刻意避免与老师交流', dimension: '社交回避' },
  { question_id: 25, question: '最近一个月我经常无故缺课', dimension: '学业倦怠' },
  { question_id: 26, question: '与父母沟通让我感到疲惫', dimension: '家庭因素' },
  { question_id: 27, question: '在课堂上我担心被点名', dimension: '焦虑恐惧' },
  { question_id: 28, question: '我有自己的学习计划和目标', dimension: '自我效能' },
  { question_id: 29, question: '我觉得同学都不喜欢我', dimension: '社交回避' },
  { question_id: 30, question: '我害怕去学校这件事本身', dimension: '焦虑恐惧' }
]

// 本地评分维度映射
const DIMENSION_MAP = {
  '焦虑恐惧': 'anxiety',
  '社交回避': 'social',
  '学业倦怠': 'burnout',
  '家庭因素': 'family',
  '自我效能': 'efficacy'
}

// 反向计分题目（自我效能维度中正面表述的题目需要反向计分）
const REVERSE_SCORE_IDS = [17, 23, 28]

Page({
  data: {
    questions: [],
    currentIndex: 0,
    currentQuestion: null,
    selectedScore: 0,
    answers: {},
    loading: true,
    optionLabels: [
      { score: 1, label: '完全不符合' },
      { score: 2, label: '不太符合' },
      { score: 3, label: '有点符合' },
      { score: 4, label: '比较符合' },
      { score: 5, label: '完全符合' }
    ]
  },

  onLoad() {
    this.fetchQuestions()
  },

  fetchQuestions() {
    this.setData({ loading: true })
    app.request({ url: '/assess/questions' })
      .then(res => {
        if (res && res.questions && res.questions.length > 0) {
          this.setData({ questions: res.questions, loading: false })
          this.showQuestion(0)
        } else {
          this.useFallback()
        }
      })
      .catch(() => {
        this.useFallback()
      })
  },

  useFallback() {
    this.setData({ questions: FALLBACK_QUESTIONS, loading: false })
    this.showQuestion(0)
  },

  showQuestion(index) {
    const { questions, answers } = this.data
    if (index >= 0 && index < questions.length) {
      const question = questions[index]
      this.setData({
        currentIndex: index,
        currentQuestion: question,
        selectedScore: answers[question.question_id] || 0
      })
    }
  },

  selectOption(e) {
    const score = e.currentTarget.dataset.score
    const { currentQuestion, answers } = this.data
    const newAnswers = { ...answers, [currentQuestion.question_id]: score }
    this.setData({ selectedScore: score, answers: newAnswers })
  },

  prevQuestion() {
    const { currentIndex } = this.data
    if (currentIndex > 0) {
      this.showQuestion(currentIndex - 1)
    }
  },

  nextQuestion() {
    const { currentIndex, questions } = this.data
    if (currentIndex < questions.length - 1) {
      this.showQuestion(currentIndex + 1)
    }
  },

  calculateScores() {
    const { questions, answers } = this.data
    const dimensions = { anxiety: 0, social: 0, burnout: 0, family: 0, efficacy: 0 }
    const counts = { anxiety: 0, social: 0, burnout: 0, family: 0, efficacy: 0 }

    questions.forEach(q => {
      const dimKey = DIMENSION_MAP[q.dimension]
      if (!dimKey) return

      let score = answers[q.question_id] || 3
      // 反向计分
      if (REVERSE_SCORE_IDS.includes(q.question_id)) {
        score = 6 - score
      }

      dimensions[dimKey] += score
      counts[dimKey] += 1
    })

    // 计算平均分并转换为百分制
    const result = {}
    for (const key in dimensions) {
      if (counts[key] > 0) {
        result[key] = Math.round((dimensions[key] / (counts[key] * 5)) * 100)
      } else {
        result[key] = 0
      }
    }

    return result
  },

  getLevel(totalScore) {
    if (totalScore < 40) return 'low'
    if (totalScore < 70) return 'medium'
    return 'high'
  },

  submit() {
    const { questions, answers } = this.data
    const answerList = questions.map(q => ({
      question_id: q.question_id,
      score: answers[q.question_id] || 0
    }))

    const unanswered = answerList.filter(a => a.score === 0).length
    if (unanswered > 0) {
      wx.showModal({
        title: '提示',
        content: `还有 ${unanswered} 题未作答，确定提交吗？`,
        confirmText: '确定提交',
        cancelText: '继续作答',
        success: (res) => {
          if (res.confirm) {
            this.doSubmit(answerList)
          }
        }
      })
    } else {
      this.doSubmit(answerList)
    }
  },

  doSubmit(answerList) {
    wx.showLoading({ title: '提交中...' })

    app.request({
      url: '/assess/submit',
      method: 'POST',
      data: { answers: answerList }
    })
      .then(res => {
        wx.hideLoading()
        const resultData = encodeURIComponent(JSON.stringify(res))
        wx.redirectTo({ url: `/pages/result/result?data=${resultData}` })
      })
      .catch(() => {
        // 后端不可用时使用本地计算
        wx.hideLoading()
        const scores = this.calculateScores()
        let totalScore = 0
        const dimKeys = Object.keys(scores)
        dimKeys.forEach(k => { totalScore += scores[k] })
        totalScore = Math.round(totalScore / dimKeys.length)

        const level = this.getLevel(totalScore)
        const resultData = {
          id: Date.now(),
          total_score: totalScore,
          level: level,
          dimensions: scores,
          suggestions: this.getSuggestions(level, scores),
          resources: this.getRecommendedResources(level),
          created_at: new Date().toISOString()
        }

        const encoded = encodeURIComponent(JSON.stringify(resultData))
        wx.redirectTo({ url: `/pages/result/result?data=${encoded}` })
      })
  },

  getSuggestions(level, scores) {
    const suggestions = {
      low: '整体状态良好，请继续保持积极的心态和健康的生活方式。定期关注自己的情绪变化，遇到小困扰时及时疏导。',
      medium: '建议你多关注自己的情绪状态，可以尝试和家人、老师或信任的朋友聊一聊。规律作息、适当运动也有助于缓解压力。',
      high: '你当前的困扰程度较高，建议尽快寻求专业心理帮助。你可以联系学校心理老师或拨打心理援助热线：12355。请记住，求助是勇敢的表现。'
    }

    const focusDims = []
    for (const [key, val] of Object.entries(scores)) {
      if (val >= 60) {
        const names = { anxiety: '焦虑恐惧', social: '社交回避', burnout: '学业倦怠', family: '家庭因素', efficacy: '自我效能' }
        focusDims.push(names[key])
      }
    }

    let focus = ''
    if (focusDims.length > 0) {
      focus = `重点关注的维度：${focusDims.join('、')}。这些方面得分偏高，可能需要更多关注和调整。`
    }

    return {
      overall: suggestions[level] || suggestions.medium,
      focus: focus
    }
  },

  getRecommendedResources(level) {
    const resources = {
      low: [
        { id: 1, title: '保持心理健康的5个好习惯', summary: '日常生活中可以帮助你维持心理平衡的实用方法' },
        { id: 2, title: '如何更好地认识自己', summary: '自我认知是心理健康的基础，学会倾听内心的声音' }
      ],
      medium: [
        { id: 3, title: '应对学习压力的有效策略', summary: '学会管理学习任务，减轻学业带来的焦虑' },
        { id: 4, title: '改善人际关系的沟通技巧', summary: '提升社交能力，建立健康的人际关系' },
        { id: 5, title: '与父母有效沟通的方法', summary: '学习如何让父母理解你的感受和需求' }
      ],
      high: [
        { id: 6, title: '寻求心理健康帮助指南', summary: '了解你可以从哪里获得专业支持' },
        { id: 7, title: '心理援助热线汇总', summary: '全国心理援助资源，随时可以获得帮助' },
        { id: 8, title: '和心理咨询师聊一聊', summary: '了解心理咨询的过程，消除对求助的顾虑' }
      ]
    }
    return resources[level] || resources.medium
  }
})
