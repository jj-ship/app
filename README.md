# 心桥 — 青少年拒学厌学心理测评系统

基于微信小程序原生的青少年心理健康测评工具，聚焦拒学、厌学、休学问题的筛查与干预引导。

## 📁 项目结构

```
workspace/
├── miniprogram/              # 微信小程序前端
│   ├── app.js                # 全局App逻辑
│   ├── app.json              # 页面路由 & tabBar配置
│   ├── app.wxss              # 全局样式（温暖治愈风）
│   ├── project.config.json   # 微信小程序项目配置
│   └── pages/
│       ├── index/            # 首页 - 欢迎banner + 测评入口
│       ├── assess/           # 答题页 - 30题量表 + 进度条
│       ├── result/           # 结果页 - 雷达图 + 维度分析 + 建议
│       ├── history/          # 历史记录列表 + 详情
│       ├── resources/        # 资源推荐列表（6分类筛选）
│       ├── resource/         # 资源详情页
│       ├── mine/             # 我的 - 个人中心
│       └── login/            # 微信授权登录
│
├── backend/                  # FastAPI 后端服务
│   ├── main.py               # 主应用 + 全部API路由
│   ├── models.py             # 数据模型（User/Assessment/Question/Resource）
│   ├── schemas.py            # Pydantic 校验模型
│   ├── database.py           # SQLite 数据库连接
│   ├── auth.py               # JWT 认证 + 微信登录
│   ├── seed_data.py          # 30题量表 + 8篇资源种子数据
│   └── requirements.txt      # Python 依赖
│
├── admin/                    # 管理后台
│   └── index.html            # 单页面管理后台（931行）
│
└── README.md                 # 本文件
```

## 🚀 快速启动

### 1. 启动后端服务

```bash
cd backend
pip3 install -r requirements.txt
python3 main.py
# 服务运行在 http://localhost:8000
# API文档 http://localhost:8000/docs
```

启动时自动创建数据库表并初始化种子数据（30道测评题 + 8篇资源文章）。

### 2. 启动管理后台

直接用浏览器打开 `admin/index.html`，或部署到任意静态文件服务器。

管理后台默认连接 `http://localhost:8000` 作为API后端。

### 3. 部署微信小程序

1. 下载并安装 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
2. 打开工具 → 导入项目 → 选择 `miniprogram/` 目录
3. 修改 `project.config.json` 中的 `appid` 为你的小程序 AppID
4. 修改 `app.js` 中 `globalData.baseUrl` 为你的后端 API 地址
5. 编译预览即可

## 🧪 量表设计

基于 Kearney SRAS-R 量表和中国青少年学业情绪问卷，设计 **5个维度30题** 量表：

| 维度 | 题量 | 测量内容 |
|------|------|----------|
| 焦虑恐惧 | 7题 | 分离焦虑、学校恐惧、躯体症状 |
| 社交回避 | 6题 | 同伴关系、社交压力、被排挤感 |
| 学业倦怠 | 6题 | 学习动力、注意力、学业压力 |
| 家庭因素 | 5题 | 家庭期望、亲子关系、沟通 |
| 自我效能 | 6题 | 自信、应对能力、未来展望 |

每题采用 Likert 5级评分（完全不符合～完全符合）。自我效能维度第4题为反向计分。

## 📊 评分与预警

| 等级 | 总分范围 | 含义 |
|------|----------|------|
| 🟢 关注 | < 2.5 | 整体状态良好 |
| 🟠 建议干预 | 2.5 ~ 3.5 | 存在中等程度困扰 |
| 🔴 急需帮助 | ≥ 3.5 | 多个维度存在明显困难 |

结果包含：雷达图可视化、各维度详细解读、总体建议、个性化资源推荐。

## 🔌 API 接口

### 公开接口
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/login | 微信登录 |
| GET | /api/assess/questions | 获取全部题目 |
| GET | /api/resources | 资源列表（支持?category=筛选） |

### 认证接口（需JWT Token）
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/user/profile | 用户信息 |
| POST | /api/assess/submit | 提交测评答案 |
| GET | /api/assess/history | 测评历史 |
| GET | /api/assess/detail/{id} | 测评详情 |
| GET | /api/resources/{id} | 资源详情 |

### 管理接口
| 方法 | 路径 | 说明 |
|------|------|------|
| GET/POST/PUT/DELETE | /admin/questions | 题库CRUD |
| GET | /admin/users | 用户列表 |
| GET | /admin/stats | 统计面板 |
| GET/POST/PUT/DELETE | /admin/resources | 资源CRUD |

## 🎨 UI 设计规范

- **主色调**：#FF8C69（珊瑚橙），辅助色：#FFAB91（浅珊瑚）
- **背景色**：#FFF5F0（暖白）
- **设计风格**：温暖治愈风，圆角卡片，柔和阴影，emoji点缀
- **排版**：大标题40rpx加粗，正文28rpx，辅助24rpx

## ⚠️ 重要说明

- 本工具为**心理筛查工具**，不能替代专业临床诊断
- 高预警等级建议寻求学校心理老师或专业心理咨询师的帮助
- 微信登录为模拟实现，正式上线需要接入微信开放平台
- 所有用户数据存储在本地SQLite数据库，生产环境建议迁移至MySQL/PostgreSQL

## 📞 心理援助资源

- 全国心理援助热线：400-161-9995
- 共青团青少年心理咨询热线：12355
- 全国未成年人心理健康辅导中心：96111
