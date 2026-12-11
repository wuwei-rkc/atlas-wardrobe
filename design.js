/* 设计衣橱 · 交互逻辑。数据来自 design-data.js，出图复用画布 IPC。
 * 不碰画布六项锁定区；独立页，与 dashboard 通过 location.href 互跳。
 */
(function () {
  'use strict';

  const D = window.DESIGN_DATA || {};
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[c]));
  const clip = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);

  const CATS = [
    { key: 'styles', label: '风格', icon: '◈', hint: '整体视觉语言，决定画面气质' },
    { key: 'palettes', label: '配色', icon: '◐', hint: '产品级完整 token 色板' },
    { key: 'fonts', label: '字体', icon: 'Aa', hint: '标题 + 正文的字体搭配' },
    { key: 'layouts', label: '布局', icon: '▦', hint: '页面区块顺序与 CTA 位置' },
    { key: 'motions', label: '动效', icon: '≈', hint: '交互动效说明，写入提示词' },
    { key: 'portraits', label: '人像', icon: '◎', hint: '从参考图库选择人像' },
    { key: 'poses', label: '姿势', icon: '◇', hint: '重心、肢体朝向与静态轮廓' },
    { key: 'actions', label: '动作参考', icon: '↗', hint: '动作起势、经过与收势' },
    { key: 'clothes', label: '服装', icon: '▱', hint: '剪裁、面料与搭配层次' },
    { key: 'icons', label: '图标', icon: '✧', hint: '图标风格与语义' }
  ];
  const TYPES = {
    ui: {
      slots: ['styles', 'palettes', 'fonts', 'layouts', 'motions', 'icons'],
      subjects: { saas: 'SaaS 官网首页', dashboard: '数据仪表盘', mobile: '移动 App 界面', ecommerce: '电商商品页', login: '登录 / 注册页', settings: '设置面板' }
    },
    graphic: {
      slots: ['styles', 'palettes', 'fonts'],
      subjects: { poster: '活动海报', editorial: '杂志封面', identity: '品牌主视觉' }
    },
    character: {
      slots: ['styles', 'palettes', 'portraits', 'poses', 'actions', 'clothes'],
      subjects: { sheet: '人物设定', pose: '姿势参考', action: '动作分镜', wardrobe: '服装设定' }
    }
  };
  const EXAMPLES = {
    poses: [['自然站姿', '重心落在一条腿，另一条腿放松，双肩自然下垂'], ['侧身回望', '身体侧转，头向后回望，手臂自然垂落']],
    actions: [['转身起步', '从站定开始，转头带动肩部，重心前移并迈步'], ['抬手挥别', '手臂由身侧抬至肩上，手腕轻摆，再缓慢收回']],
    clothes: [['工装叠穿', '短工装外套、棉质内搭、宽腿长裤，强调口袋与明线'], ['轻便户外', '轻薄防风外套、弹力长裤、低帮徒步鞋']]
  };
  const STYLE_ZH = {
    'Minimalism & Swiss Style': '极简与瑞士风格', 'Neumorphism': '新拟态', 'Glassmorphism': '玻璃拟态',
    'Brutalism': '粗野主义', '3D & Hyperrealism': '3D 与超写实', 'Vibrant & Block-based': '活力色块',
    'Dark Mode (OLED)': '深色模式（OLED）', 'Accessible & Ethical': '无障碍与伦理设计', 'Claymorphism': '黏土拟态',
    'Aurora UI': '极光界面', 'Retro-Futurism': '复古未来主义', 'Flat Design': '扁平设计',
    'Skeuomorphism': '拟物化', 'Liquid Glass': '液态玻璃', 'Motion-Driven': '动效驱动',
    'Micro-interactions': '微交互', 'Inclusive Design': '包容性设计', 'Zero Interface': '零界面',
    'Soft UI Evolution': '柔和界面进化', 'Data-Dense Dashboard': '高密度数据仪表盘', 'Heat Map & Heatmap Style': '热力图风格',
    'Executive Dashboard': '管理决策仪表盘', 'Real-Time Monitoring': '实时监控', 'Drill-Down Analytics': '下钻分析',
    'Comparative Analysis Dashboard': '对比分析仪表盘', 'Predictive Analytics': '预测分析', 'User Behavior Analytics': '用户行为分析',
    'Financial Dashboard': '金融仪表盘', 'Sales Intelligence Dashboard': '销售智能仪表盘', 'Neubrutalism': '新粗野主义',
    'Bento Box Grid': '便当格网格', 'Y2K Aesthetic': 'Y2K 千禧美学', 'Cyberpunk UI': '赛博朋克界面',
    'Organic Biophilic': '有机亲生物', 'AI-Native UI': '原生 AI 界面', 'Memphis Design': '孟菲斯设计',
    'Vaporwave': '蒸汽波', 'Dimensional Layering': '维度分层', 'Exaggerated Minimalism': '夸张极简',
    'Kinetic Typography': '动态字体', 'Parallax Storytelling': '视差叙事', 'Swiss Modernism 2.0': '瑞士现代主义 2.0',
    'HUD / Sci-Fi FUI': 'HUD / 科幻 FUI', 'Pixel Art': '像素艺术', 'Spatial UI (VisionOS)': '空间界面（VisionOS）',
    'E-Ink / Paper': '电子墨水 / 纸张', 'Gen Z Chaos / Maximalism': 'Z 世代混沌 / 极繁', 'Biomimetic / Organic 2.0': '仿生 / 有机 2.0',
    'Anti-Polish / Raw Aesthetic': '反精致 / 原始美学', 'Tactile Digital / Deformable UI': '触感数字 / 可变形界面', 'Nature Distilled': '自然提炼',
    'Interactive Cursor Design': '交互光标设计', 'Voice-First Multimodal': '语音优先多模态', '3D Product Preview': '3D 产品预览',
    'Gradient Mesh / Aurora Evolved': '渐变网格 / 极光进化', 'Editorial Grid / Magazine': '编辑网格 / 杂志', 'Chromatic Aberration / RGB Split': '色差 / RGB 分离',
    'Vintage Analog / Retro Film': '复古模拟 / 胶片', 'Bauhaus (包豪斯)': '包豪斯', 'Minimalist Monochrome': '极简单色',
    'Modern Dark (Cinema Mobile)': '现代暗色（电影手机）', 'SaaS Mobile (High-Tech Boutique)': 'SaaS 移动端（高科技精品）', 'Terminal CLI (Mobile)': '终端 CLI（移动端）',
    'Kinetic Brutalism (Mobile)': '动态粗野主义（移动端）', 'Flat Design Mobile (Touch-First)': '扁平移动端（触控优先）', 'Material 3 Expressive (Mobile)': 'Material 3 表现力（移动端）',
    'Neo Brutalism (Mobile)': '新粗野主义（移动端）', 'Bold Typography (Mobile Poster)': '粗体排版（移动海报）', 'Academia (Scholarly Mobile)': '学术风（移动端）',
    'Cyberpunk Mobile HUD': '赛博朋克移动 HUD', 'Bitcoin DeFi (Mobile)': '比特币 DeFi（移动端）', 'Claymorphism (Mobile)': '黏土拟态（移动端）',
    'Enterprise SaaS (Mobile)': '企业 SaaS（移动端）', 'Sketch Hand-Drawn (Mobile)': '手绘草图（移动端）', 'Neumorphism (Mobile)': '新拟态（移动端）',
    'Fluent 2': 'Fluent 2', 'Shopify Polaris': 'Shopify Polaris', 'Adobe Spectrum': 'Adobe Spectrum',
    'Spectrum 2': 'Spectrum 2', 'Apple Native Experience': '苹果原生体验'
  };
  const FONT_ZH = {
    'Classic Elegant': '经典优雅', 'Modern Professional': '现代专业', 'Tech Startup': '科技创业',
    'Editorial Classic': '经典编辑', 'Minimal Swiss': '极简瑞士', 'Playful Creative': '俏皮创意',
    'Bold Statement': '醒目宣言', 'Wellness Calm': '疗愈平静', 'Developer Mono': '开发者等宽',
    'Retro Vintage': '复古 vintage', 'Geometric Modern': '几何现代', 'Luxury Serif': '奢华衬线',
    'Friendly SaaS': '友好 SaaS', 'News Editorial': '新闻编辑', 'Handwritten Charm': '手写魅力',
    'Corporate Trust': '企业可信', 'Brutalist Raw': '粗野原始', 'Fashion Forward': '时尚前沿',
    'Soft Rounded': '柔和圆体', 'Premium Sans (DM Sans)': '高级无衬线（DM Sans）', 'Vietnamese Friendly': '越南语友好',
    'Japanese Elegant': '日文优雅', 'Korean Modern': '韩文现代', 'Chinese Traditional': '中文繁体',
    'Chinese Simplified': '中文简体', 'Arabic Elegant': '阿拉伯语优雅', 'Thai Modern': '泰文现代',
    'Hebrew Modern': '希伯来语现代', 'Legal Professional': '法律专业', 'Medical Clean': '医疗清洁',
    'Financial Trust': '金融可信', 'Real Estate Luxury': '地产奢华', 'Restaurant Menu': '餐厅菜单',
    'Art Deco': '装饰艺术', 'Magazine Style': '杂志风格', 'Crypto/Web3': '加密 / Web3',
    'Gaming Bold': '游戏粗体', 'Indie/Craft': '独立 / 手作', 'Startup Bold (Outfit + Rubik)': '创业粗体（Outfit + Rubik）',
    'E-commerce Clean': '电商清爽', 'Academic/Research': '学术研究', 'Dashboard Data': '仪表盘数据',
    'Music/Entertainment': '音乐娱乐', 'Minimalist Portfolio': '极简作品集', 'Kids/Education': '儿童教育',
    'Wedding/Romance': '婚礼浪漫', 'Science/Tech': '科学技术', 'Accessibility First': '无障碍优先',
    'Sports/Fitness': '运动健身', 'Luxury Minimalist': '奢华极简', 'Tech/HUD Mono': '科技 / HUD 等宽',
    'Pixel Retro': '像素复古', 'Neubrutalist Bold': '新粗野粗体', 'Academic/Archival': '学术档案',
    'Spatial Clear': '空间清晰', 'Kinetic Motion': '动态动效', 'Gen Z Brutal': 'Z 世代粗野',
    'Bauhaus Geometric': '包豪斯几何', 'Minimalist Monochrome Editorial': '极简单色编辑', 'Modern Dark Cinema (Inter System)': '现代暗色电影（Inter System）',
    'SaaS Mobile Boutique (Calistoga + Inter)': 'SaaS 移动精品（Calistoga + Inter）', 'Terminal CLI Monospace': '终端 CLI 等宽',
    'Kinetic Brutalism (Space Grotesk)': '动态粗野主义（Space Grotesk）', 'Flat Design Mobile (System Bold)': '扁平移动端（系统粗体）',
    'Material You MD3 (Roboto System)': 'Material You MD3（Roboto System）', 'Neo Brutalism Mobile (Space Grotesk Bold)': '新粗野移动端（Space Grotesk Bold）',
    'Bold Typography Mobile (Inter Poster)': '粗体移动端（Inter Poster）', 'Academia Mobile (Cormorant + Crimson + Cinzel)': '学术移动端（Cormorant + Crimson + Cinzel）',
    'Cyberpunk Mobile (Orbitron + JetBrains Mono)': '赛博朋克移动端（Orbitron + JetBrains Mono）', 'Web3 Bitcoin DeFi (Space Grotesk + Inter + Mono)': 'Web3 比特币 DeFi（Space Grotesk + Inter + Mono）',
    'Claymorphism Mobile (Nunito + DM Sans)': '黏土拟态移动端（Nunito + DM Sans）', 'Enterprise SaaS Mobile (Plus Jakarta Sans)': '企业 SaaS 移动端（Plus Jakarta Sans）',
    'Sketch Hand-Drawn Mobile (Kalam + Patrick Hand)': '手绘移动端（Kalam + Patrick Hand）', 'Neumorphism Mobile (Plus Jakarta Sans + System)': '新拟态移动端（Plus Jakarta Sans + System）'
  };
  const LAYOUT_ZH = {
    'Hero + Features + CTA': '主视觉 + 功能 + 行动按钮', 'Hero + Testimonials + CTA': '主视觉 + 口碑 + 行动按钮',
    'Product Demo + Features': '产品演示 + 功能', 'Minimal Single Column': '极简单列',
    'Funnel (3-Step Conversion)': '三步转化漏斗', 'Comparison Table + CTA': '对比表 + 行动按钮',
    'Lead Magnet + Form': '引流资料 + 表单', 'Pricing Page + CTA': '定价页 + 行动按钮',
    'Video-First Hero': '视频优先主视觉', 'Scroll-Triggered Storytelling': '滚动触发叙事',
    'AI Personalization Landing': 'AI 个性化落地页', 'Waitlist/Coming Soon': '候补名单 / 即将上线',
    'Comparison Table Focus': '对比表聚焦', 'Pricing-Focused Landing': '定价聚焦落地页',
    'App Store Style Landing': '应用商店风落地页', 'FAQ/Documentation Landing': '常见问题 / 文档落地页',
    'Immersive/Interactive Experience': '沉浸式交互体验', 'Event/Conference Landing': '活动 / 会议落地页',
    'Product Review/Ratings Focused': '产品评测 / 评分聚焦', 'Community/Forum Landing': '社区 / 论坛落地页',
    'Before-After Transformation': '前后对比转变', 'Marketplace / Directory': '市场 / 目录',
    'Newsletter / Content First': 'newsletter / 内容优先', 'Webinar Registration': '网络研讨会报名',
    'Enterprise Gateway': '企业门户', 'Portfolio Grid': '作品集网格',
    'Horizontal Scroll Journey': '横向滚动旅程', 'Bento Grid Showcase': '便当格展示',
    'Interactive 3D Configurator': '交互式 3D 配置器', 'AI-Driven Dynamic Landing': 'AI 驱动动态落地页',
    'Feature-Rich Showcase': '丰富功能展示', 'Hero-Centric Design': '主视觉中心设计',
    'Trust & Authority + Conversion': '信任权威 + 转化', 'Real-Time / Operations Landing': '实时 / 运营落地页'
  };
  const MOTION_ZH = {
    'Hover Micro-interaction': '悬停微交互', 'Scroll Reveal': '滚动显现', 'Stagger List': '交错列表',
    'Page Transition': '页面切换', 'Parallax Scroll': '视差滚动', 'Loading / Skeleton': '加载 / 骨架屏',
    'Carousel / Auto-Rotation': '轮播 / 自动旋转', 'Ambient / Continuous Decoration': '环境 / 持续装饰'
  };
  const ICON_ZH = {
    'list': '列表', 'arrow-left': '向左箭头', 'arrow-right': '向右箭头', 'caret-down': '向下折叠', 'caret-up': '向上展开',
    'house': '首页', 'x': '关闭', 'arrow-square-out': '向外跳转', 'plus': '添加', 'minus': '移除',
    'trash': '删除', 'pencil-simple': '编辑', 'floppy-disk': '保存', 'download-simple': '下载', 'upload-simple': '上传',
    'copy': '复制', 'share': '分享', 'magnifying-glass': '搜索', 'funnel': '筛选', 'gear': '设置',
    'check': '确认', 'check-circle': '完成', 'x-circle': '失败', 'warning': '警告', 'warning-circle': '警示',
    'info': '信息', 'circle-notch': '加载', 'clock': '时钟', 'envelope': '邮件', 'chat-circle': '聊天',
    'phone': '电话', 'paper-plane-tilt': '发送', 'bell': '通知', 'user': '用户', 'users': '用户组',
    'user-plus': '添加用户', 'sign-in': '登录', 'sign-out': '退出', 'image': '图片', 'video': '视频',
    'play': '播放', 'pause': '暂停', 'speaker-high': '音量', 'microphone': '麦克风', 'camera': '相机',
    'shopping-cart': '购物车', 'shopping-bag': '购物袋', 'credit-card': '银行卡', 'currency-dollar': '金额',
    'tag': '标签', 'gift': '礼物', 'percent': '折扣', 'chart-bar': '柱状图', 'chart-pie': '饼图',
    'trend-up': '上升趋势', 'trend-down': '下降趋势', 'pulse': '脉冲', 'database': '数据库', 'file': '文件',
    'file-text': '文本文件', 'folder': '文件夹', 'folder-open': '打开文件夹', 'paperclip': '附件', 'link': '链接',
    'clipboard': '剪贴板', 'grid-four': '网格', 'list-bullets': '项目列表', 'columns': '分栏', 'arrows-out': '展开',
    'arrows-in': '收起', 'sidebar': '侧边栏', 'heart': '喜欢', 'star': '收藏', 'thumbs-up': '赞同',
    'thumbs-down': '不赞同', 'bookmark': '书签', 'flag': '标记', 'device-mobile': '手机', 'device-tablet': '平板',
    'monitor': '显示器', 'laptop': '笔记本', 'printer': '打印', 'lock': '锁定', 'lock-open': '解锁',
    'shield': '安全', 'key': '密钥', 'eye': '可见', 'eye-slash': '隐藏', 'map-pin': '定位',
    'map-trifold': '地图', 'compass': '指南针', 'globe': '全球', 'calendar': '日历', 'arrows-clockwise': '顺时针刷新',
    'arrow-counter-clockwise': '逆时针刷新', 'arrow-clockwise': '顺时针', 'code': '代码', 'terminal': '终端',
    'git-branch': '分支', 'github-logo': 'GitHub', 'bold-typography-icon-system': '粗体图标系统',
    'cyberpunk-icon-system': '赛博朋克图标系统', 'academia-icon-system': '学术图标系统',
    'web3-bitcoin-icon-system': 'Web3 比特币图标系统', 'icon-context-accessibility': '无障碍图标'
  };
  const PALETTE_ZH = {
    'SaaS (General)': 'SaaS 通用', 'Micro SaaS': '微型 SaaS', 'E-commerce': '电商', 'E-commerce Luxury': '奢侈品电商',
    'B2B Service': 'B2B 服务', 'Financial Dashboard': '金融仪表盘', 'Analytics Dashboard': '数据分析仪表盘',
    'Healthcare App': '医疗健康应用', 'Educational App': '教育应用', 'Creative Agency': '创意机构',
    'Portfolio/Personal': '作品集 / 个人', 'Gaming': '游戏', 'Government/Public Service': '政务 / 公共服务',
    'Fintech/Crypto': '金融科技 / 加密', 'Social Media App': '社交媒体应用', 'Productivity Tool': '效率工具',
    'Design System/Component Library': '设计系统 / 组件库', 'AI/Chatbot Platform': 'AI / 聊天机器人平台',
    'NFT/Web3 Platform': 'NFT / Web3 平台', 'Creator Economy Platform': '创作者经济平台',
    'Remote Work/Collaboration Tool': '远程协作工具', 'Mental Health App': '心理健康应用', 'Pet Tech App': '宠物科技应用',
    'Smart Home/IoT Dashboard': '智能家居 / 物联网仪表盘', 'EV/Charging Ecosystem': '电动车 / 充电生态',
    'Subscription Box Service': '订阅盒服务', 'Podcast Platform': '播客平台', 'Dating App': '交友应用',
    'Micro-Credentials/Badges Platform': '微证书 / 徽章平台', 'Knowledge Base/Documentation': '知识库 / 文档',
    'Hyperlocal Services': '本地生活服务', 'Beauty/Spa/Wellness Service': '美容 / 水疗 / 养生服务',
    'Luxury/Premium Brand': '奢华 / 高端品牌', 'Restaurant/Food Service': '餐饮服务', 'Fitness/Gym App': '健身应用',
    'Real Estate/Property': '房地产', 'Travel/Tourism Agency': '旅行 / 旅游机构', 'Hotel/Hospitality': '酒店 / 接待',
    'Wedding/Event Planning': '婚礼 / 活动策划', 'Legal Services': '法律服务', 'Insurance Platform': '保险平台',
    'Banking/Traditional Finance': '银行 / 传统金融', 'Online Course/E-learning': '在线课程 / 在线教育',
    'Non-profit/Charity': '非营利 / 慈善', 'Music Streaming': '音乐流媒体', 'Video Streaming/OTT': '视频流媒体 / OTT',
    'Job Board/Recruitment': '招聘平台', 'Marketplace (P2P)': 'P2P 市场', 'Logistics/Delivery': '物流 / 配送',
    'Agriculture/Farm Tech': '农业 / 农场科技', 'Construction/Architecture': '建筑 / 建造',
    'Automotive/Car Dealership': '汽车 / 经销商', 'Photography Studio': '摄影工作室', 'Coworking Space': '联合办公',
    'Home Services (Plumber/Electrician)': '家政服务（水电维修）', 'Childcare/Daycare': '儿童照护',
    'Senior Care/Elderly': '养老照护', 'Medical Clinic': '诊所', 'Pharmacy/Drug Store': '药房',
    'Dental Practice': '牙科诊所', 'Veterinary Clinic': '兽医诊所', 'Florist/Plant Shop': '花店 / 植物店',
    'Bakery/Cafe': '烘焙 / 咖啡馆', 'Brewery/Winery': '酒庄 / 精酿', 'Airline': '航空公司',
    'News/Media Platform': '新闻 / 媒体平台', 'Magazine/Blog': '杂志 / 博客', 'Freelancer Platform': '自由职业者平台',
    'Marketing Agency': '营销机构', 'Event Management': '活动管理', 'Membership/Community': '会员 / 社区',
    'Newsletter Platform': 'newsletter 平台', 'Digital Products/Downloads': '数字产品 / 下载',
    'Church/Religious Organization': '教堂 / 宗教组织', 'Sports Team/Club': '运动团队 / 俱乐部',
    'Museum/Gallery': '博物馆 / 美术馆', 'Theater/Cinema': '剧院 / 电影院', 'Language Learning App': '语言学习应用',
    'Coding Bootcamp': '编程训练营', 'Cybersecurity Platform': '网络安全平台', 'Developer Tool / IDE': '开发者工具 / IDE',
    'Biotech / Life Sciences': '生物科技 / 生命科学', 'Space Tech / Aerospace': '航天科技 / 航空航天',
    'Architecture / Interior': '建筑 / 室内', 'Quantum Computing Interface': '量子计算界面',
    'Biohacking / Longevity App': '生物黑客 / 长寿应用', 'Autonomous Drone Fleet Manager': '自主无人机机队管理',
    'Generative Art Platform': '生成艺术平台', 'Spatial Computing OS / App': '空间计算系统 / 应用',
    'Sustainable Energy / Climate Tech': '可持续能源 / 气候科技', 'Personal Finance Tracker': '个人财务追踪',
    'Chat & Messaging App': '聊天 / 通讯应用', 'Notes & Writing App': '笔记 / 写作应用', 'Habit Tracker': '习惯追踪',
    'Food Delivery / On-Demand': '外卖 / 按需服务', 'Ride Hailing / Transportation': '网约车 / 交通',
    'Recipe & Cooking App': '食谱 / 烹饪应用', 'Meditation & Mindfulness': '冥想 / 正念', 'Weather App': '天气应用',
    'Diary & Journal App': '日记 / 手账应用', 'CRM & Client Management': 'CRM / 客户管理',
    'Inventory & Stock Management': '库存管理', 'Flashcard & Study Tool': '闪卡 / 学习工具',
    'Booking & Appointment App': '预约 / 预约管理应用', 'Invoice & Billing Tool': '发票 / 账单工具',
    'Grocery & Shopping List': '杂货 / 购物清单', 'Timer & Pomodoro': '计时器 / 番茄钟',
    'Parenting & Baby Tracker': '育儿 / 婴儿追踪', 'Scanner & Document Manager': '扫描 / 文档管理',
    'Calendar & Scheduling App': '日历 / 日程应用', 'Password Manager': '密码管理', 'Expense Splitter / Bill Split': '分账 / 账单分摊',
    'Voice Recorder & Memo': '录音 / 备忘录', 'Bookmark & Read-Later': '书签 / 稍后阅读', 'Translator App': '翻译应用',
    'Calculator & Unit Converter': '计算器 / 单位换算', 'Alarm & World Clock': '闹钟 / 世界时钟',
    'File Manager & Transfer': '文件管理 / 传输', 'Email Client': '邮件客户端', 'Casual Puzzle Game': '休闲益智游戏',
    'Trivia & Quiz Game': '知识问答游戏', 'Card & Board Game': '卡牌 / 桌游', 'Idle & Clicker Game': '放置 / 点击游戏',
    'Word & Crossword Game': '单词 / 填字游戏', 'Arcade & Retro Game': '街机 / 复古游戏', 'Photo Editor & Filters': '照片编辑 / 滤镜',
    'Short Video Editor': '短视频编辑器', 'Drawing & Sketching Canvas': '绘画 / 草图画布', 'Music Creation & Beat Maker': '音乐创作 / 节拍制作',
    'Meme & Sticker Maker': '表情包 / 贴纸制作', 'AI Photo & Avatar Generator': 'AI 照片 / 头像生成',
    'Link-in-Bio Page Builder': '个人主页聚合制作', 'Wardrobe & Outfit Planner': '衣橱 / 搭配规划', 'Plant Care Tracker': '植物养护追踪',
    'Book & Reading Tracker': '图书 / 阅读追踪', 'Couple & Relationship App': '情侣 / 关系应用', 'Family Calendar & Chores': '家庭日历 / 家务',
    'Mood Tracker': '情绪追踪', 'Gift & Wishlist': '礼物 / 心愿单', 'Running & Cycling GPS': '跑步 / 骑行 GPS',
    'Yoga & Stretching Guide': '瑜伽 / 拉伸指导', 'Sleep Tracker': '睡眠追踪', 'Calorie & Nutrition Counter': '热量 / 营养统计',
    'Period & Cycle Tracker': '经期 / 周期追踪', 'Medication & Pill Reminder': '用药 / 服药提醒', 'Water & Hydration Reminder': '喝水 / 补水提醒',
    'Fasting & Intermittent Timer': '断食 / 间歇计时', 'Anonymous Community / Confession': '匿名社区 / 树洞',
    'Local Events & Discovery': '本地活动 / 发现', 'Study Together / Virtual Coworking': '一起学习 / 虚拟自习',
    'Coding Challenge & Practice': '编程挑战 / 练习', 'Kids Learning (ABC & Math)': '儿童学习（ABC 与数学）',
    'Music Instrument Learning': '乐器学习', 'Parking Finder': '停车查找', 'Public Transit Guide': '公共交通指南',
    'Road Trip Planner': '公路旅行规划', 'VPN & Privacy Tool': 'VPN / 隐私工具', 'Emergency SOS & Safety': '紧急 SOS / 安全',
    'Wallpaper & Theme App': '壁纸 / 主题应用', 'White Noise & Ambient Sound': '白噪音 / 环境音',
    'Home Decoration & Interior Design': '家居装饰 / 室内设计', 'Academic Journal / Scholarly Publishing': '学术期刊 / 学术出版',
    'API Developer Portal': 'API 开发者门户', 'Forum / Discussion Board': '论坛 / 讨论区', 'Directory / Listing Site': '目录 / 列表网站',
    'Status Page / Incident Management': '状态页 / 事件管理', 'Wiki / Encyclopedia': 'Wiki / 百科全书', 'Auction Platform': '拍卖平台',
    'Changelog / Release Notes': '更新日志 / 发布说明', 'Citizen Science Platform': '公民科学平台', 'Classifieds / Buy-Sell': '分类信息 / 二手交易',
    'Conference / Symposium Landing Page': '会议 / 研讨会落地页', 'Crowdfunding Platform': '众筹平台', 'Digital Signage / Kiosk': '数字标牌 / 自助终端',
    'E-signature / Document Workflow': '电子签名 / 文档流程', 'Feature Flag / Config Management': '功能开关 / 配置管理',
    'Government Portal / Civic Services': '政务门户 / 公共服务', 'Grant / Funding Portal': '补助 / 资助门户', 'LMS (Learning Management System)': 'LMS（学习管理系统）',
    'No-code / Low-code Builder': '无代码 / 低代码构建器', 'Open Source Project Landing': '开源项目落地页',
    'Patient Portal / Health Records': '患者门户 / 健康档案', 'Patent / IP Database': '专利 / 知识产权数据库',
    'Q&A Community Platform': '问答社区平台', 'Research Lab / University Department': '实验室 / 大学院系', 'Resume / CV Builder': '简历 / CV 制作',
    'Review Platform': '评测平台', 'RPA / Automation Dashboard': 'RPA / 自动化仪表盘', 'Survey / Form Builder': '问卷 / 表单构建器',
    'Telemedicine Platform': '远程医疗平台', 'Testimonial & Social Proof Widget': '用户评价 / 社会证明组件',
    'Ticketing & Box Office': '票务 / 售票', 'GIS / Web Map Dashboard': 'GIS / 网页地图仪表盘',
    'Earth Observation / Satellite Imagery Viewer': '地球观测 / 卫星影像查看器'
  };
  const MEDIA = {
    image: ['text-to-image'], video: ['text-to-video'], audio: ['text-to-audio', 'text-to-music']
  };
  const REFERENCE_MEDIA = { image: 'image-to-image', video: 'image-to-video' };
  // 独立版只接受公开图库 https 图片；不接受 file:// 本地路径，避免本地文件被当作参考上传
  const validReference = image => typeof image === 'string' &&
    /^https:\/\/raw\.githubusercontent\.com\/anhao\/ai-pose-gallery-zh\/main\/img\//.test(image);
  const selectedReferences = () => ['portraits', 'clothes', 'poses']
    .filter(key => TYPES[state.type].slots.includes(key) && validReference(state.picked[key]?.image))
    .map(key => ({ ...state.picked[key], key }));
  const enabledReferences = () => selectedReferences().filter(ref => !state.excludedReferences.includes(ref.id));
  const referenceField = model => {
    const fields = model?.fields || [];
    const images = fields.filter(f => ['images', 'image'].includes(f.type) && f.role !== 'lastFrame');
    return images.find(f => f.required) || images.find(f => f.type === 'images') || images[0];
  };
  const PACK_KEY = 'atlas.design.packs';
  let packs = [];
  let packPreview = null;
  function packItem(pack, item) {
    return { ...item, id: `pack:${pack.source}:${pack.id}:${item.id}`, sourceName: pack.name };
  }
  function packOptions(key, random) {
    return packs.filter(pack => pack.enabled && (!random || pack.random))
      .flatMap(pack => pack.items.filter(item => item.category === key).map(item => packItem(pack, item)));
  }
  function outfitConflict() {
    const blended = state.fusion.length >= 2;
    const items = activeCats().filter(cat => !blended || cat.key !== 'styles')
      .map(cat => state.picked[cat.key]).filter(Boolean);
    if (blended) items.push(...state.fusion.map(part => part.style));
    return window.DesignPacks.conflict(items);
  }
  const SKILL_KEY = 'atlas.design.skills';
  const activeCats = () => TYPES[state.type].slots.map(key => CATS.find(c => c.key === key));
  const optionsFor = (key, random = false) => [
    ...(D[key] || []),
    ...(EXAMPLES[key] || []).map(([name, detail], i) => ({ id: key + '-' + i, name, detail })),
    ...(state.skills[key] || []),
    ...packOptions(key, random)
  ];
  const inputField = model => (model.fields || []).find(f =>
    f.type === 'textarea' && ['prompt', 'text', 'text_prompt'].includes(f.key));

  const zhCache = new WeakMap();
  function displayName(item, cat) {
    if (!item) return '';
    if (zhCache.has(item)) return zhCache.get(item);
    const map = { styles: STYLE_ZH, palettes: PALETTE_ZH, fonts: FONT_ZH, layouts: LAYOUT_ZH, motions: MOTION_ZH, icons: ICON_ZH }[cat];
    const name = map?.[item.name] || item.name || '';
    zhCache.set(item, name);
    return name;
  }
  function searchText(item, cat) {
    return [item.name, displayName(item, cat), item.category, item.type, item.keywords, item.bestFor, item.notes, item.mood]
      .filter(Boolean).join(' ').toLowerCase();
  }
  function sectionLabel(text) {
    const map = {
      navigation: '导航', nav: '导航', hero: '主视觉', features: '功能', feature: '功能',
      testimonials: '口碑', cta: '行动按钮', footer: '页脚', pricing: '定价',
      demo: '演示', faq: '常见问题', documentation: '文档', community: '社区',
      gallery: '画廊', portfolio: '作品集', blog: '博客', newsletter: '订阅',
      'social proof': '社会证明', stats: '数据', metrics: '指标', video: '视频'
    };
    const key = String(text || '').trim().toLowerCase();
    return map[key] || text;
  }
  function hashText(text) {
    let h = 0;
    for (let i = 0; i < String(text).length; i++) h = (h * 31 + String(text).charCodeAt(i)) >>> 0;
    return h;
  }
  function styleVisualVars(item) {
    const found = String(item.colors || '').match(/#[0-9a-f]{3,8}\b/gi) || [];
    const dark = /dark|cyber|hud|terminal|noir|vapor|pixel/i.test(item.name);
    const h = hashText(item.name) % 360;
    const bg = found[0] || (dark ? `hsl(${h} 24% 12%)` : `hsl(${h} 28% 92%)`);
    const fg = found[1] || (dark ? `hsl(${h} 18% 88%)` : `hsl(${h} 32% 22%)`);
    const accent = found[2] || `hsl(${(h + 42) % 360} 72% 56%)`;
    const radius = /brutal|raw|terminal|swiss|minimal|flat/i.test(item.name) ? '2px' : /glass|clay|soft|liquid/i.test(item.name) ? '14px' : '8px';
    return `--sv-bg:${bg};--sv-fg:${fg};--sv-accent:${accent};--sv-radius:${radius}`;
  }
  function iconGlyph(name) {
    const glyphs = {
      'list': '☰', 'arrow-left': '←', 'arrow-right': '→', 'caret-down': '⌄', 'caret-up': '⌃',
      'house': '⌂', 'x': '×', 'arrow-square-out': '↗', 'plus': '＋', 'minus': '−',
      'trash': '⌫', 'pencil-simple': '✎', 'floppy-disk': '▣', 'download-simple': '↓', 'upload-simple': '↑',
      'copy': '⧉', 'share': '↗', 'magnifying-glass': '⌕', 'funnel': '▽', 'gear': '⚙',
      'check': '✓', 'check-circle': '✔', 'x-circle': '⊗', 'warning': '⚠', 'warning-circle': '⚠',
      'info': 'ⓘ', 'circle-notch': '◌', 'clock': '◷', 'envelope': '✉', 'chat-circle': '◌',
      'phone': '☎', 'paper-plane-tilt': '➤', 'bell': '◔', 'user': '◯', 'users': '◉',
      'user-plus': '⊕', 'sign-in': '→', 'sign-out': '←', 'image': '▧', 'video': '▷',
      'play': '▶', 'pause': 'Ⅱ', 'speaker-high': '◖', 'microphone': '◉', 'camera': '◉',
      'shopping-cart': '🛒', 'shopping-bag': '🛍', 'credit-card': '▭', 'currency-dollar': '¥',
      'tag': '⌘', 'gift': '🎁', 'percent': '%', 'chart-bar': '▥', 'chart-pie': '◕',
      'trend-up': '↗', 'trend-down': '↘', 'pulse': '∿', 'database': '▤', 'file': '▱',
      'file-text': '▤', 'folder': '▱', 'folder-open': '▰', 'paperclip': '⌁', 'link': '∞',
      'clipboard': '▥', 'grid-four': '▦', 'list-bullets': '≡', 'columns': '▥', 'arrows-out': '⤢',
      'arrows-in': '⤡', 'sidebar': '▯', 'heart': '♡', 'star': '☆', 'thumbs-up': '👍',
      'thumbs-down': '👎', 'bookmark': '⚑', 'flag': '⚑', 'device-mobile': '▯', 'device-tablet': '▭',
      'monitor': '▣', 'laptop': '▤', 'printer': '▦', 'lock': '🔒', 'lock-open': '🔓',
      'shield': '◇', 'key': '⚿', 'eye': '◉', 'eye-slash': '⊘', 'map-pin': '⌖',
      'map-trifold': '◇', 'compass': '✧', 'globe': '◎', 'calendar': '▦', 'arrows-clockwise': '↻',
      'arrow-counter-clockwise': '↺', 'arrow-clockwise': '↻', 'code': '‹›', 'terminal': '›_',
      'git-branch': '⑂', 'github-logo': '◉'
    };
    return glyphs[name] || '✧';
  }
  function optionVisual(item, cat) {
    const v = hashText(item.name) % 4;
    if (item.image) return `<img class="dw-reference-thumb" src="${esc(item.image)}" alt="${esc(item.name)}">`;
    if (cat === 'styles') return `<div class="dw-style-vis" data-v="${v}" style="${styleVisualVars(item)}" aria-hidden="true"><span>STYLE ${String(v + 1).padStart(2, '0')}</span></div>`;
    if (cat === 'palettes') {
      const t = item.tokens || {};
      const vars = `--p-bg:${t.background || '#f8fafc'};--p-card:${t.card || '#fff'};--p-fg:${t.foreground || '#1e293b'};--p-primary:${t.primary || '#2563eb'};--p-border:${t.border || '#e2e8f0'}`;
      return `<div class="dw-palette-vis" style="${vars}" aria-hidden="true">
        <div class="dw-palette-mini"><b></b><span></span><i></i></div>
        <div class="dw-palette-swatches">${['primary','secondary','accent','background','foreground'].map(k => `<i style="background:${esc(t[k] || '#ddd')}"></i>`).join('')}</div>
      </div>`;
    }
    if (cat === 'fonts') return `<div class="dw-font-vis" style="font-family:'${esc(item.heading)}','${esc(item.body)}',sans-serif" aria-hidden="true"><span>Aa</span><b>永</b><small>${esc(item.category || '字体搭配')}</small></div>`;
    if (cat === 'layouts') return `<div class="dw-layout-vis" data-v="${v}" aria-hidden="true"><i></i><i></i><i></i><i></i></div>`;
    if (cat === 'motions') return `<div class="dw-motion-vis" aria-hidden="true"><i></i><i></i><i></i></div>`;
    if (cat === 'icons') return `<div class="dw-icon-vis" aria-hidden="true">${iconGlyph(item.name)}</div>`;
    return '';
  }
  function hexToRgb(hex) {
    const s = String(hex || '').trim().replace('#', '');
    if (s.length === 3) return s.split('').map(c => parseInt(c + c, 16));
    if (s.length === 6) return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
    return null;
  }
  function rgbToHex(rgb) {
    return '#' + rgb.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  }
  function mixHex(hex, target, amount) {
    const a = hexToRgb(hex), b = hexToRgb(target);
    return a && b ? rgbToHex(a.map((v, i) => v + (b[i] - v) * amount)) : hex;
  }
  function luminance(hex) {
    const rgb = hexToRgb(hex);
    if (!rgb) return 0;
    const lin = rgb.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
    return .2126 * lin[0] + .7152 * lin[1] + .0722 * lin[2];
  }
  function contrastRatio(a, b) {
    const l1 = luminance(a), l2 = luminance(b);
    return (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05);
  }
  function readableAccent(hex, bg, theme) {
    if (!hexToRgb(hex) || !hexToRgb(bg)) return hex;
    let out = hex;
    const target = theme === 'light' ? '#000000' : '#ffffff';
    for (let i = 0; i < 24 && contrastRatio(out, bg) < 4.5; i++) out = mixHex(out, target, .07);
    return out;
  }
  function hexToRgba(hex, alpha) {
    const rgb = hexToRgb(hex);
    return rgb ? `rgba(${rgb.join(',')},${alpha})` : hex;
  }
  function styleRadius(style) {
    const name = style?.name || '';
    if (/brutal|raw|terminal|swiss|minimal|flat/i.test(name)) return 3;
    if (/glass|clay|soft|liquid|organic|tactile/i.test(name)) return 16;
    if (/y2k|retro|memphis|vapor|chrome/i.test(name)) return 13;
    return 10;
  }

  const STORE_KEY = 'atlas.design.outfits';

  const state = {
    cat: 'styles',
    type: 'ui',
    skills: {},
    models: [],
    availableModels: [],
    fusion: [],
    excludedReferences: [],
    modelRequest: 0,
    search: '',
    picked: {},          // cat -> item object
    outfits: [],
    generating: false,
    theme: 'light',
    skin: true,
    viewport: 'desktop',
    grid: true
  };

  /* ---------- 初始化 ---------- */
  async function init() {
    // 反推提示词页「送设计衣橱」回传：直接填入提示词框
    try {
      const fromReverse = sessionStorage.getItem('reverse-to-design');
      sessionStorage.removeItem('reverse-to-design');
      if (fromReverse) {
        $('dw-prompt').value = fromReverse;
        const len = $('dw-prompt-len');
        if (len) len.textContent = fromReverse.length + ' 字';
      }
    } catch (_) {}
    // 先渲染 + 绑定事件，不依赖任何 IPC。
    // 之前的写法把 bind() 放在 await getSettings() 之后，IPC 一慢/一挂，整个页面就成了静态死页。
    loadOutfits();
    try { state.skills = JSON.parse(localStorage.getItem(SKILL_KEY)) || {}; } catch (_) {}
    try { packs = JSON.parse(localStorage.getItem(PACK_KEY)) || []; if (!Array.isArray(packs)) packs = []; } catch (_) {}
    try { state.skin = localStorage.getItem('atlas.design.skin') !== 'off'; } catch (_) {}
    renderSubjects();
    loadModels();
    renderCats();
    renderOptions();
    renderSlots();
    renderFusion();
    renderPreview();
    buildPrompt();
    bind();
    updateThemeButton();
    window.__designReady = true;

    // 主题与模型属于增强项，异步补齐，失败不影响交互
    try {
      const s = await window.api.getSettings();
      state.theme = s.theme || 'light';
      applyTheme(state.theme);
    } catch (_) {}
  }

  function applyTheme(theme) {
    let mode = theme;
    if (mode === 'system') mode = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = mode || 'light';
    updateThemeButton();
    applyOutfitSkin();
  }
  function updateThemeButton() {
    const dark = document.documentElement.dataset.theme !== 'light';
    $('dw-theme-icon').textContent = dark ? '☀' : '☾';
    document.querySelector('.dw-theme-text').textContent = dark ? '浅色' : '深色';
  }
  function applyOutfitSkin() {
    const root = document.documentElement;
    const skinBtn = $('dw-skin');
    if (skinBtn) skinBtn.setAttribute('aria-pressed', String(state.skin));
    if (!state.skin) {
      root.dataset.skin = 'off';
      root.style.removeProperty('--dw-live-accent');
      root.style.removeProperty('--dw-live-accent-soft');
      root.style.removeProperty('--dw-live-on-accent');
      root.style.removeProperty('--dw-live-radius');
      root.style.removeProperty('--dw-live-font');
      return;
    }
    root.dataset.skin = 'on';
    const theme = root.dataset.theme || 'light';
    const panel = getComputedStyle(root).getPropertyValue('--dw-panel').trim() || (theme === 'light' ? '#fbf9f4' : '#1c1c1c');
    const accentVar = getComputedStyle(root).getPropertyValue('--dw-accent').trim();
    const fallback = /^(#|rgb)/i.test(accentVar) ? accentVar : (theme === 'light' ? '#a8762b' : '#d4a24c');
    const pal = state.picked.palettes;
    const accent = readableAccent(pal?.tokens?.primary || pal?.tokens?.accent || fallback, panel, theme);
    const onAccent = contrastRatio(accent, '#ffffff') >= contrastRatio(accent, '#111111') ? '#ffffff' : '#111111';
    const style = state.fusion.length >= 2 ? [...fusionShares()].sort((a, b) => b.weight - a.weight)[0].style : state.picked.styles;
    const font = state.picked.fonts;
    root.style.setProperty('--dw-live-accent', accent);
    root.style.setProperty('--dw-live-accent-soft', hexToRgba(accent, theme === 'light' ? .11 : .16));
    root.style.setProperty('--dw-live-on-accent', onAccent);
    root.style.setProperty('--dw-live-radius', styleRadius(style) + 'px');
    root.style.setProperty('--dw-live-font', font ? `'${String(font.heading).replace(/["']/g, '')}', '${String(font.body).replace(/["']/g, '')}', -apple-system, BlinkMacSystemFont, "Microsoft YaHei", sans-serif` : '-apple-system, BlinkMacSystemFont, "Microsoft YaHei", "PingFang SC", sans-serif');
  }

  function loadOutfits() {
    try { state.outfits = JSON.parse(localStorage.getItem(STORE_KEY) || '[]') || []; }
    catch (_) { state.outfits = []; }
    $('dw-my-count').textContent = state.outfits.length;
  }
  function saveOutfits() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state.outfits)); }
    catch (e) { showError('收藏失败：' + (e.message || e)); }
    $('dw-my-count').textContent = state.outfits.length;
  }

  /* ---------- 衣柜分类与选项 ---------- */
  function renderCats() {
    const cats = activeCats();
    $('dw-cat-total').textContent = cats.length + ' 类';
    $('dw-cats').innerHTML = cats.map(c => {
      const n = optionsFor(c.key).length;
      return `<button class="dw-cat${state.cat === c.key ? ' active' : ''}" data-cat="${c.key}" title="${esc(c.hint)}"><span class="dw-cat-icon">${c.icon}</span><span class="dw-cat-label">${c.label}</span><span class="dw-cat-n">${n}</span></button>`;
    }).join('');
    $('dw-cats').querySelectorAll('[data-cat]').forEach(b => {
      b.addEventListener('click', () => {
        state.cat = b.dataset.cat;
        state.search = ''; $('dw-search').value = '';
        renderCats(); renderOptions();
      });
    });
  }

  function optTitle(item, cat) {
    const name = displayName(item, cat);
    if (cat === 'palettes') return `<span class="dw-swatch" style="background:${esc(item.tokens?.primary || '#888')}"></span>${esc(name)}`;
    return esc(name);
  }
  function optMeta(item, cat) {
    if (item.detail) return esc(item.detail);
    if (cat === 'styles') {
      const type = ({ General: '通用', 'Platform/Material': '平台 / 材质' })[item.type] || item.type;
      return `${esc(type || '视觉风格')} · ${esc(clip(item.keywords, 76))}`;
    }
    if (cat === 'palettes') return `产品级语义色板 · ${Object.keys(item.tokens || {}).length} 个色值<div class="dw-palette-strip">${['primary','secondary','accent','background','border'].map(k => `<i style="background:${esc(item.tokens?.[k] || '#ddd')}"></i>`).join('')}</div>`;
    if (cat === 'fonts') return `${esc(item.heading)} + ${esc(item.body)} · ${esc(clip(item.mood, 64))}`;
    if (cat === 'layouts') return `区块顺序与主按钮位置已写入提示词 · ${esc(clip(item.cta, 60))}`;
    if (cat === 'motions') return `${esc(MOTION_ZH[item.name] || displayName(item, cat))} · ${esc(item.duration || '')} · ${esc(clip(item.keywords, 60))}`;
    if (cat === 'icons') return `${esc(item.category || '图标')} · ${esc(clip(item.semantic || item.keywords, 70))}`;
    return '';
  }

  function renderOptions() {
    const cat = CATS.find(c => c.key === state.cat);
    $('dw-hint').textContent = cat ? cat.hint : '';
    let list = optionsFor(state.cat);
    const selected = state.picked[state.cat];
    if (selected?.image) list = [selected, ...list];
    const q = state.search.trim().toLowerCase();
    if (q) list = list.filter(it => searchText(it, state.cat).includes(q));
    const box = $('dw-options');
    if (!list.length) {
      box.innerHTML = '<div class="dw-empty">' + (state.cat === 'portraits' && !q ? '点击「从图库选择参考」选择人像' : '没有匹配的选项') + '</div>';
      return;
    }
    box.innerHTML = list.map((it, i) => {
      const picked = state.picked[state.cat] && state.picked[state.cat].id === it.id;
      const zh = displayName(it, state.cat);
      const en = it.name && it.name !== zh ? `<div class="dw-opt-en">${esc(it.name)}</div>` : '';
      return `<button type="button" aria-pressed="${Boolean(picked)}" class="dw-opt-card${picked ? ' picked' : ''}" data-idx="${i}">
        <span class="dw-opt-index">${String(i + 1).padStart(2, '0')}</span>
        ${optionVisual(it, state.cat)}
        <div class="dw-opt-title">${optTitle(it, state.cat)}</div>
        ${en}
        ${it.sourceName ? `<div class="dw-opt-en">${esc(it.sourceName)}</div>` : ''}
        <div class="dw-opt-meta">${optMeta(it, state.cat)}</div>
      </button>`;
    }).join('');
    box.querySelectorAll('[data-idx]').forEach(el => {
      el.addEventListener('click', () => {
        const it = list[Number(el.dataset.idx)];
        const cur = state.picked[state.cat];
        if (cur && cur.id === it.id) delete state.picked[state.cat];
        else state.picked[state.cat] = it;
        renderCats(); renderOptions(); renderSlots(); renderPreview(); filterModels();
      });
    });
  }

  /* ---------- 已选槽位 ---------- */
  function renderSlots() {
    const cats = activeCats();
    $('dw-slots').innerHTML = cats.map(c => {
      const it = c.key === 'styles' && state.fusion.length >= 2
        ? { name: state.fusion.map(part => displayName(part.style, 'styles')).join(' + ') }
        : state.picked[c.key];
      return `<button type="button" class="dw-slot${it ? ' filled' : ''}" data-slot="${c.key}" title="点击切换到该分类">
        <div class="dw-slot-label">${c.icon} ${c.label}</div>
        <div class="dw-slot-val">${it ? esc(displayName(it, c.key)) : '未选择'}</div>
      </button>`;
    }).join('');
    $('dw-slots').querySelectorAll('[data-slot]').forEach(el => {
      el.addEventListener('click', () => {
        state.cat = el.dataset.slot; state.search = ''; $('dw-search').value = '';
        renderCats(); renderOptions();
      });
    });
    const parts = cats.filter(c => state.picked[c.key] && (c.key !== 'styles' || state.fusion.length < 2)).map(c => clip(displayName(state.picked[c.key], c.key), 18));
    if (state.fusion.length >= 2) parts.unshift(state.fusion.map(part => displayName(part.style, 'styles')).join(' + '));
    $('dw-outfit-name').textContent = parts.length ? parts.join(' · ') : '未命名搭配';
    const filled = cats.filter(c => state.picked[c.key] || (c.key === 'styles' && state.fusion.length >= 2)).length;
    $('dw-outfit-count').textContent = filled + ' / ' + cats.length;
    $('dw-outfit-progress').style.width = (cats.length ? filled / cats.length * 100 : 0) + '%';
  }

  /* ---------- 实时预览：用选中的 token 真渲染 ---------- */
  function renderPreview() {
    const pal = state.picked.palettes;
    const font = state.picked.fonts?.heading ? state.picked.fonts : null;
    const blend = fusionShares();
    const style = blend.length >= 2 ? [...blend].sort((a, b) => b.weight - a.weight)[0].style : state.picked.styles;
    const layout = state.picked.layouts;
    const icon = state.picked.icons;
    const t = pal?.tokens || {
      primary: '#2563eb', onPrimary: '#fff', secondary: '#3b82f6', onSecondary: '#000',
      accent: '#ea580c', onAccent: '#000', background: '#f8fafc', foreground: '#1e293b',
      card: '#fff', cardForeground: '#1e293b', muted: '#e9eff8', mutedForeground: '#475569', border: '#e2e8f0'
    };
    const root = $('dw-preview');
    const artboard = $('dw-artboard');
    const radius = style ? (/brutal|raw|terminal|swiss|minimal|flat/i.test(style.name) ? '3px' : /glass|clay|soft|liquid|organic/i.test(style.name) ? '16px' : '10px') : '10px';
    root.style.cssText = [
      `--mock-bg:${t.background}`, `--mock-fg:${t.foreground}`,
      `--mock-primary:${t.primary}`, `--mock-on-primary:${t.onPrimary}`,
      `--mock-accent:${t.accent}`, `--mock-accent-soft:${t.accent}22`,
      `--mock-card:${t.card}`, `--mock-border:${t.border}`,
      `--mock-muted:${t.muted}`, `--mock-muted-fg:${t.mutedForeground}`,
      `--mock-radius:${radius}`,
      `--mock-font:${font ? `'${font.heading}', '${font.body}', sans-serif` : 'sans-serif'}`
    ].join(';');

    root.dataset.type = state.type;
    artboard.dataset.type = state.type;
    artboard.classList.toggle('mobile', state.type === 'ui' && state.viewport === 'mobile');
    $('dw-gallery-open').hidden = state.type !== 'character';
    const previewNote = { ui: '本地界面样稿', graphic: '本地版式样稿', character: '人物设定卡' };
    const custom = activeCats().some(c => state.picked[c.key]?.id?.startsWith('custom-'));
    $('dw-preview-note').textContent = previewNote[state.type] +
      (state.skin ? ' · 界面已联动' : '') +
      (blend.length >= 2 ? ' · 显示主画风' : '') +
      (custom && state.type !== 'character' ? ' · 自定义说明用于生成' : '');
    updatePreviewBadges();
    renderDna();
    $('dw-artboard-sticker').textContent = state.fusion.length >= 2
      ? 'MIX 02'
      : style ? displayName(style, 'styles').slice(0, 10) : 'LOOK 01';
    applyOutfitSkin();

    const hasSelection = activeCats().some(c => state.picked[c.key]) || state.fusion.length >= 2;
    if (!hasSelection) {
      root.innerHTML = `<div class="dw-preview-empty"><div><span class="dw-empty-mark">◈</span><h3>从一件单品开始</h3><p>在左侧选择风格、配色或字体，试衣镜会实时渲染对应的设计样稿。</p></div></div>`;
      return;
    }
    if (state.type === 'graphic') {
      root.innerHTML = `<div class="dw-poster"><span class="dw-poster-mark" aria-hidden="true"></span>
        <h2>${esc(subjectText())}</h2><p>${esc(style ? displayName(style, 'styles') : '选择视觉风格')}</p></div>`;
      return;
    }
    if (state.type === 'character') {
      root.innerHTML = `<div class="dw-character"><h2>${esc(subjectText())}</h2>
        <p>${esc(style ? displayName(style, 'styles') : '')}</p><dl>${activeCats().filter(c => ['portraits', 'poses', 'actions', 'clothes'].includes(c.key)).map(c => {
          const item = state.picked[c.key];
          const image = validReference(item?.image)
            ? `<img class="dw-reference-image" src="${esc(item.image)}" alt="${esc(item.name)}">` : '';
          const text = item?.image ? [displayName(item, c.key), item.detail].filter(Boolean).join(' · ') : item?.detail || '待搭配';
          return `<div><dt>${c.label}</dt><dd>${image}${esc(text)}</dd></div>`;
        }).join('')}</dl></div>`;
      return;
    }
    const ic = icon ? displayName(icon, 'icons').slice(0, 2) : '✧';
    const sections = layout?.sections ? layout.sections.split(/[>,]/).map(s => sectionLabel(clip(s, 26))).filter(Boolean).slice(0, 4) : ['导航', '主视觉', '功能', '页脚'];
    root.innerHTML = `
      <div class="dw-mock-nav">
        <span class="dw-mock-logo">◈ 品牌</span>
        <div class="dw-mock-links">${sections.map(s => `<span>${esc(s)}</span>`).join('')}</div>
      </div>
      <div class="dw-mock-hero">
        <h2>${esc(style ? displayName(style, 'styles') : '你的设计搭配')}</h2>
        <p>${esc(style ? `以${displayName(style, 'styles')}为核心，强调清晰层级、留白与统一视觉语言。` : '从左侧衣柜挑选设计元素，这里会实时变成对应的设计稿。配色、字体与圆角都会跟随选择变化。')}</p>
        <div class="dw-mock-btns"><span class="dw-mock-btn">主要按钮</span><span class="dw-mock-btn ghost">次要按钮</span></div>
        <div class="dw-mock-specimen">
          <div class="dw-mock-spec-item"><span>主色</span><i style="background:${esc(t.primary)}"></i><b>${esc(t.primary)}</b></div>
          <div class="dw-mock-spec-item"><span>强调</span><i style="background:${esc(t.accent)}"></i><b>${esc(t.accent)}</b></div>
          <div class="dw-mock-spec-item"><span>标题</span><b>${esc(font ? font.heading : '系统无衬线')}</b></div>
          <div class="dw-mock-spec-item"><span>圆角</span><b>${esc(radius)}</b></div>
        </div>
      </div>
      <div class="dw-mock-grid">
        ${[['✦','清晰','结构分明、层级有序'],['◐',ic,'统一视觉语言与图标'],['▤','高效','行动按钮位置明确、转化友好']].map(x => `
          <div class="dw-mock-card"><div class="ic">${esc(x[1])}</div><b>${esc(x[0])} ${esc(x[2].slice(0,2))}</b><span>${esc(x[2])}</span><span class="dw-mock-tag">${esc(t.primary)}</span></div>
        `).join('')}
      </div>`;
  }

  function updatePreviewBadges() {
    const cats = activeCats();
    const items = cats.filter(c => state.picked[c.key] && (c.key !== 'styles' || state.fusion.length < 2))
      .map(c => ({ label: c.label, name: displayName(state.picked[c.key], c.key) }));
    if (state.fusion.length >= 2) items.unshift({ label: '风格', name: state.fusion.map(part => displayName(part.style, 'styles')).join(' + ') });
    $('dw-preview-badges').innerHTML = items.map(it => `<span class="dw-badge"><b>${esc(it.label)}</b>${esc(it.name)}</span>`).join('');
  }

  function renderDna() {
    const chips = [];
    const pal = state.picked.palettes;
    const font = state.picked.fonts;
    const style = state.fusion.length >= 2 ? [...fusionShares()].sort((a, b) => b.weight - a.weight)[0].style : state.picked.styles;
    const layout = state.picked.layouts;
    if (pal?.tokens) {
      const swatches = ['primary', 'accent', 'background', 'foreground'].map(k =>
        `<i style="background:${esc(pal.tokens[k] || '#ddd')}"></i>`).join('');
      chips.push(`<span class="dw-dna-chip"><span class="dw-dna-swatches">${swatches}</span><b>${esc(displayName(pal, 'palettes'))}</b><span class="dw-dna-mono">${esc(pal.tokens.primary || '')}</span></span>`);
    }
    if (font) chips.push(`<span class="dw-dna-chip">字体 <b>${esc(font.heading)}</b> / ${esc(font.body)}</span>`);
    if (style) chips.push(`<span class="dw-dna-chip">圆角 <b>${styleRadius(style)}px</b></span>`);
    if (layout) chips.push(`<span class="dw-dna-chip">布局 <b>${esc(displayName(layout, 'layouts'))}</b></span>`);
    if (!chips.length) chips.push('<span class="dw-dna-chip">选一件单品，设计规格会自动写在这里</span>');
    $('dw-dna').innerHTML = chips.join('');
  }

  /* ---------- Prompt 拼接 ---------- */
  function renderSubjects(subject) {
    const sel = $('dw-subject');
    sel.innerHTML = Object.entries(TYPES[state.type].subjects).map(([key, name]) =>
      `<option value="${key}">${name}</option>`).join('');
    if (Object.hasOwn(TYPES[state.type].subjects, subject)) sel.value = subject;
  }

  function subjectText() {
    return TYPES[state.type].subjects[$('dw-subject').value];
  }

  function fusionShares() {
    const total = state.fusion.reduce((sum, part) => sum + part.weight, 0);
    const shares = state.fusion.map(part => {
      const raw = 100 * part.weight / total;
      return { ...part, percent: Math.floor(raw), remainder: raw % 1 };
    });
    const remainder = 100 - shares.reduce((sum, part) => sum + part.percent, 0);
    const ranked = [...shares].sort((a, b) => b.remainder - a.remainder);
    for (const part of ranked.slice(0, remainder)) part.percent += 1;
    return shares;
  }

  function updateFusion() {
    const shares = fusionShares();
    $('dw-fusion-count').textContent = shares.length ? `${shares.length} 种` : '';
    shares.forEach((part, i) => {
      const output = $('dw-fusion-weights').querySelector(`[data-share="${i}"]`);
      if (output) output.textContent = part.percent + '%';
    });
    $('dw-fusion-status').textContent = shares.length < 2
      ? '至少加入两种画风，比例将写入生成指令。'
      : '合计 100%。比例用于引导模型融合画风，实际效果取决于模型。';
    renderSlots();
    renderPreview();
    buildPrompt();
  }

  function renderFusion() {
    const available = optionsFor('styles').filter(style => !state.fusion.some(part => part.style.id === style.id));
    $('dw-fusion-style').innerHTML = available.map(style =>
      `<option value="${esc(style.id)}">${esc(displayName(style, 'styles'))}</option>`).join('');
    $('dw-fusion-style').disabled = state.fusion.length >= 4 || !available.length;
    $('dw-fusion-add').disabled = $('dw-fusion-style').disabled;
    $('dw-fusion-weights').innerHTML = state.fusion.map(({ style, weight }, i) =>
      `<div class="dw-fusion-row">
        <label for="dw-weight-${i}">${esc(displayName(style, 'styles'))}</label>
        <input id="dw-weight-${i}" data-weight="${i}" type="range" min="1" max="100" value="${weight}">
        <output for="dw-weight-${i}" data-share="${i}"></output>
        <button class="dw-link" type="button" data-remove-style="${i}" aria-label="移除 ${esc(style.name)}">移除</button>
      </div>`).join('');
    updateFusion();
  }

  function styleCues(style) {
    if (style.detail) return style.detail;
    return state.type === 'ui' ? style.prompt || style.keywords : style.keywords;
  }

  function buildPrompt() {
    const conflict = outfitConflict();
    $('dw-pack-conflict').textContent = conflict;
    $('dw-pack-conflict').hidden = !conflict;
    const medium = $('dw-medium').value;
    const extra = $('dw-extra').value.trim();
    const mediumLabel = $('dw-medium').selectedOptions[0].text;
    const model = state.models.find(m => m.id === $('dw-model').value);
    const generateText = state.generating ? '生成中…' : `生成${mediumLabel}`;
    const generateSpan = document.querySelector('#dw-generate span');
    if (generateSpan) generateSpan.textContent = generateText;
    else $('dw-generate').textContent = generateText;
    $('dw-billing').textContent = model?.billing?.priceText || '调用已配置的模型，生成可能产生费用';
    const field = inputField(model || {});
    const directions = {
      text: '用中文输出可执行的设计方案，说明每个已选元素如何体现。',
      image: '生成静态设计效果，确保主要设计特征清晰可见。',
      video: state.picked.actions && state.type === 'character' ? '用连续镜头展示动作的起势、经过与收势。' : '用连续镜头展示设计效果。',
      audio: '将设计主题转化为可试听的音频；体现氛围、节奏和环境。'
    };
    const bits = [`${$('dw-type').selectedOptions[0].text} · ${subjectText()}`, directions[medium]];
    const colors = { primary: '主色', secondary: '辅助色', accent: '强调色', background: '背景色', foreground: '文字色' };
    for (const { key, label } of activeCats()) {
      const item = state.picked[key];
      if (!item || item.image || (key === 'styles' && state.fusion.length >= 2) || medium === 'audio' || (key === 'motions' && medium === 'image')) continue;
      const detail = item.detail || {
        styles: styleCues(item),
        palettes: Object.entries(colors)
          .filter(([key]) => item.tokens?.[key]).map(([key, label]) => `${label} ${item.tokens[key]}`).join('，'),
        fonts: [item.heading && '标题 ' + item.heading, item.body && '正文 ' + item.body].filter(Boolean).join('，'),
        layouts: [item.sections, item.cta && '主要操作 ' + item.cta].filter(Boolean).join('；'),
        motions: [item.keywords, item.duration, item.easing].filter(Boolean).join('，'),
        icons: item.style || item.keywords
      }[key];
      const zh = displayName(item, key);
      const name = zh !== item.name ? `${zh}（${item.name}）` : zh;
      bits.push(`${label}：${name}${detail ? ' · ' + detail : ''}`);
    }
    if (state.fusion.length >= 2 && medium !== 'audio') {
      const blend = fusionShares().map(({ style, percent }) => {
        const cues = styleCues(style);
        const zh = displayName(style, 'styles');
        return `${zh !== style.name ? zh + '（' + style.name + '）' : zh} ${percent}%${cues ? '（' + cues + '）' : ''}`;
      });
      bits.push('画风融合：' + blend.join('；') + '。将特征融合成一致的视觉语言。');
    }
    if (extra) bits.push(extra);
    const prompt = field?.key === 'text' ? extra : bits.join('\n');
    $('dw-prompt').value = prompt;
    $('dw-prompt-len').textContent = prompt.length + ' 字';
  }

  async function loadModels(rebuild = true) {
    const request = ++state.modelRequest;
    const medium = $('dw-medium').value;
    const select = $('dw-model');
    state.models = [];
    state.availableModels = [];
    renderReferenceInputs(null);
    select.disabled = medium === 'text';
    select.innerHTML = medium === 'text'
      ? '<option>工作台语言模型路由</option>'
      : '<option value="">加载模型…</option>';
    if (medium === 'text') { updateInputLabel(rebuild); return; }
    try {
      const r = await window.api.canvasListModels({});
      if (request !== state.modelRequest) return;
      state.availableModels = Array.isArray(r) ? r : r?.models || [];
      filterModels(rebuild);
      return;
    } catch (_) {
      if (request !== state.modelRequest) return;
      select.innerHTML = '<option value="">画布通道不可用</option>';
    }
    updateInputLabel(rebuild);
  }

  function filterModels(rebuild = true) {
    const medium = $('dw-medium').value;
    const select = $('dw-model');
    if (medium !== 'text' && state.availableModels.length) {
      const refs = enabledReferences();
      const withImages = refs.length && REFERENCE_MEDIA[medium];
      const categories = withImages ? [REFERENCE_MEDIA[medium]] : MEDIA[medium];
      const previous = select.value;
      state.models = state.availableModels.filter(model => {
        if (!model || model.enabled === false || !categories.includes(model.category)) return false;
        const prompt = inputField(model);
        const image = withImages ? referenceField(model) : null;
        return prompt && (!withImages || image) && !model.fields.some(field =>
          field !== prompt && field !== image && field.required &&
          (field.default == null || field.default === '' || (Array.isArray(field.default) && !field.default.length)));
      });
      select.innerHTML = state.models.map(model =>
        `<option value="${esc(model.id)}">${esc(model.name || model.id)}</option>`).join('') ||
        `<option value="">${withImages ? '没有启用的参考图模型' : '没有可直接使用的模型'}</option>`;
      if (state.models.some(model => model.id === previous)) select.value = previous;
    }
    updateInputLabel(rebuild);
  }

  function referenceInputs(model) {
    const refs = enabledReferences();
    const field = REFERENCE_MEDIA[$('dw-medium').value] ? referenceField(model) : null;
    const choice = $('dw-reference-choice');
    if (!field || !refs.length) return [];
    if (refs.length === 1 || (field.type === 'images' && (!field.maxItems || refs.length <= field.maxItems))) return refs;
    return refs.filter(ref => ref.key === choice.value);
  }

  function renderReferenceInputs(model) {
    const all = selectedReferences();
    const refs = enabledReferences();
    const medium = $('dw-medium').value;
    const field = REFERENCE_MEDIA[medium] ? referenceField(model) : null;
    const choice = $('dw-reference-choice');
    const previous = choice.hidden ? '' : choice.value;
    $('dw-reference-input').hidden = !all.length;
    const toggles = $('dw-reference-toggles');
    const signature = JSON.stringify(all.map(ref => [ref.id, ref.name, refs.some(enabled => enabled.id === ref.id)]));
    if (toggles.dataset.signature !== signature) {
      toggles.dataset.signature = signature;
      toggles.innerHTML = all.map(ref => `<label><input type="checkbox" value="${esc(ref.id)}"${refs.some(enabled => enabled.id === ref.id) ? ' checked' : ''}> ${esc(ref.name)}</label>`).join('');
    }
    const chooseOne = field && (field.type === 'image' || (field.maxItems && refs.length > field.maxItems));
    choice.hidden = !chooseOne || refs.length < 2;
    choice.innerHTML = (choice.hidden ? '' : '<option value="">请选择本次发送的图片</option>') +
      refs.map(ref => `<option value="${ref.key}">${esc(ref.name)}</option>`).join('');
    if (refs.some(ref => ref.key === previous)) choice.value = previous;
    const sending = referenceInputs(model);
    $('dw-reference-summary').textContent = field
      ? (sending.length ? '将发送 ' + sending.map(ref => ref.name).join('、') : '请选择一张参考图')
      : (REFERENCE_MEDIA[medium] && refs.length ? '请选择支持参考图的模型' : '本次仅发送文字');
  }

  function updateInputLabel(rebuild = true) {
    const model = state.models.find(m => m.id === $('dw-model').value);
    renderReferenceInputs(model);
    const narration = inputField(model || {})?.key === 'text';
    $('dw-prompt-label').textContent = narration ? '朗读正文' : '生成提示词';
    if (rebuild) buildPrompt();
    else $('dw-prompt').dispatchEvent(new Event('input'));
  }

  function setProgress(on, pct, msg) {
    $('dw-progress').hidden = !on;
    if (on) {
      $('dw-bar-fill').style.width = Math.max(0, Math.min(100, pct || 0)) + '%';
      $('dw-progress-text').textContent = msg || '';
    }
  }
  function showError(msg) {
    $('dw-error').hidden = false; $('dw-error').textContent = msg;
  }
  function clearError() { $('dw-error').hidden = true; $('dw-error').textContent = ''; }

  async function generate() {
    if (state.generating) return;
    clearError();
    const conflict = outfitConflict();
    if (conflict) { showError(conflict); return; }
    const modelId = $('dw-model').value;
    const medium = $('dw-medium').value;
    const model = state.models.find(m => m.id === modelId);
    if (medium !== 'text' && !model) { showError('请在「画布 → 模型管理」启用兼容模型'); return; }
    const title = `${subjectText()} · ${$('dw-medium').selectedOptions[0].text}`;
    const prompt = $('dw-prompt').value.trim();
    if (!prompt) { showError('请填写生成提示词或朗读正文'); return; }

    const refs = enabledReferences();
    const field = REFERENCE_MEDIA[medium] && refs.length ? referenceField(model) : null;
    const sending = field ? referenceInputs(model) : [];
    if (REFERENCE_MEDIA[medium] && refs.length && (!field || !sending.length)) {
      showError('请选择兼容模型及本次发送的参考图');
      return;
    }

    state.generating = true;
    $('dw-generate').disabled = true;
    const generatingSpan = document.querySelector('#dw-generate span');
    if (generatingSpan) generatingSpan.textContent = '生成中…';
    else $('dw-generate').textContent = '生成中…';
    $('dw-result').hidden = true;
    $('dw-result-img').replaceChildren();
    setProgress(true, 4, '提交任务…');

    let jobId = '';
    try {
      if (medium === 'text') {
        const result = await window.api.modelChat({
          type: 'chat', stream: false, source: 'design',
          messages: [{ role: 'user', content: prompt }]
        });
        if (!result?.ok || !result.text?.trim()) throw new Error(result?.error || '模型未返回设计方案');
        showResult(title, '', result.modelName || '', `<pre>${esc(result.text)}</pre>`);
        return;
      }
      const defaults = await window.api.canvasDefaultValues(modelId);
      const values = { ...defaults?.values, [inputField(model).key]: prompt };
      if (field) {
        // 画布上传本地文件，在线图片使用原图地址。
        values[field.key] = field.type === 'images' ? sending.map(ref => ref.image) : sending[0].image;
      }
      const sub = await window.api.canvasSubmitJob({
        modelId, values, priceConfirmed: true, note: '设计衣橱 · ' + title
      });
      if (!sub || !sub.ok) throw new Error((sub && sub.error) || '提交失败');
      jobId = sub.jobId;
      setProgress(true, 12, '任务已排队，等待生成…');

      let job = null;
      const deadline = Date.now() + Math.max(model.pollTimeoutMs || 0, 15 * 60 * 1000);
      while (Date.now() < deadline) {
        await new Promise(r => setTimeout(r, 2000));
        const g = await window.api.canvasGetJob(jobId);
        if (!g?.ok) throw new Error(g?.error || '无法查询任务进度，可在画布继续查看');
        job = g.job;
        if (!job) throw new Error('画布任务已不存在');
        const pct = 12 + (job.pct || 0) * 0.82;
        setProgress(true, pct, `${job.step || job.status} · ${job.message || ''}`);
        if (job.status === 'failed' || job.status === 'cancelled') throw new Error(job.error || '生成失败');
        if (job.status === 'succeeded') break;
      }
      if (job?.status !== 'succeeded') throw new Error('等待超时，可在画布查看任务进度');
      const files = (job.results || []).filter(x => x?.type === 'file' && (x.url || x.path));
      if (!files.length) throw new Error('模型没有返回可展示的文件');
      const content = files.map(file => {
        const src = esc(file.url || ('canvas://' + String(file.path).replace(/\\/g, '/')));
        if (medium === 'video') return `<video src="${src}" controls preload="metadata"></video>`;
        if (medium === 'audio') return `<audio src="${src}" controls preload="metadata"></audio>`;
        return `<img src="${src}" alt="设计效果图">`;
      }).join('');
      showResult(title, files[0].path, `任务 ${jobId}`, content);
    } catch (e) {
      setProgress(false);
      showError((e && e.message || e) + (jobId ? `（任务 ${jobId}）` : ''));
    } finally {
      setProgress(false);
      state.generating = false;
      $('dw-generate').disabled = false;
      const finalSpan = document.querySelector('#dw-generate span');
      if (finalSpan) finalSpan.textContent = '生成' + $('dw-medium').selectedOptions[0].text;
      else $('dw-generate').textContent = '生成' + $('dw-medium').selectedOptions[0].text;
    }
  }

  function showResult(title, path, footer, content) {
    $('dw-result-title').textContent = title;
    $('dw-result-img').innerHTML = content;
    $('dw-open-result').dataset.path = path || '';
    $('dw-open-result').hidden = !path;
    $('dw-result-foot').textContent = footer;
    $('dw-result').hidden = false;
  }

  /* ---------- 收藏 / 我的衣柜 ---------- */
  function currentOutfit() {
    return {
      id: 'of-' + Date.now(),
      name: $('dw-outfit-name').textContent,
      at: new Date().toLocaleString('zh-CN'),
      type: state.type,
      subject: $('dw-subject').value,
      medium: $('dw-medium').value,
      extra: $('dw-extra').value,
      model: $('dw-model').value,
      picked: JSON.parse(JSON.stringify(state.picked)),
      fusion: state.fusion.map(part => ({ ...part })),
      excludedReferences: state.excludedReferences.filter(id => selectedReferences().some(ref => ref.id === id)),
      promptVersion: 2,
      prompt: $('dw-prompt').value
    };
  }
  function saveCurrent() {
    const parts = activeCats().filter(c => state.picked[c.key]);
    if (!parts.length && state.fusion.length < 2) { showError('先挑几件再收藏'); return; }
    const o = currentOutfit();
    $('dw-save-name').value = o.name;
    $('dw-save-dialog').showModal();
  }
  function renderDrawer() {
    const box = $('dw-drawer-body');
    if (!state.outfits.length) { box.innerHTML = '<div class="dw-empty">还没有收藏的搭配</div>'; return; }
    box.innerHTML = state.outfits.map((o, i) => {
      const slots = (Object.hasOwn(TYPES, o.type) ? TYPES[o.type] : TYPES.ui).slots;
      const meta = CATS.filter(c => slots.includes(c.key) && o.picked[c.key]).map(c => `${c.label}：${clip(displayName(o.picked[c.key], c.key), 20)}`).join(' · ');
      return `<div class="dw-saved" data-i="${i}">
        <div class="dw-saved-head"><b>${esc(o.name)}</b>
          <div class="dw-saved-actions"><button class="dw-link" data-act="wear">穿上</button><button class="dw-link" data-act="del">删除</button></div>
        </div>
        <div class="dw-saved-meta">${esc(o.type && TYPES[o.type] ? ({ ui: '界面', graphic: '平面', character: '人物' })[o.type] : '界面')} · ${esc(meta)}<br>${esc(o.at || '')}</div>
      </div>`;
    }).join('');
    box.querySelectorAll('[data-i]').forEach(el => {
      el.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => {
        const i = Number(el.dataset.i);
        if (b.dataset.act === 'wear') {
          wearOutfit(state.outfits[i]);
        } else {
          state.outfits.splice(i, 1); saveOutfits(); renderDrawer();
        }
      }));
    });
  }

  function refreshOutfit() {
    if (!TYPES[state.type].slots.includes(state.cat)) state.cat = 'styles';
    state.search = ''; $('dw-search').value = '';
    renderCats(); renderOptions(); renderSlots(); renderPreview(); filterModels();
  }

  async function wearOutfit(outfit) {
    state.type = Object.hasOwn(TYPES, outfit.type) ? outfit.type : 'ui';
    $('dw-type').value = state.type;
    state.picked = JSON.parse(JSON.stringify(outfit.picked));
    state.fusion = Array.isArray(outfit.fusion) ? outfit.fusion.filter(part =>
      part?.style?.id && Number.isFinite(part.weight) && part.weight >= 1 && part.weight <= 100).slice(0, 4).map(part => ({ ...part })) : [];
    state.excludedReferences = Array.isArray(outfit.excludedReferences) ? outfit.excludedReferences : [];
    $('dw-fusion').open = state.fusion.length > 0;
    renderSubjects(outfit.subject);
    $('dw-medium').value = ['text', 'image', 'video', 'audio'].includes(outfit.medium) ? outfit.medium : 'image';
    $('dw-extra').value = outfit.extra || '';
    $('dw-drawer').hidden = true;
    refreshOutfit();
    renderFusion();
    const loading = loadModels(false);
    const request = state.modelRequest;
    const restorePrompt = outfit.prompt && (outfit.promptVersion === 2 || !selectedReferences().length);
    if (restorePrompt) $('dw-prompt').value = outfit.prompt;
    await loading;
    if (request !== state.modelRequest) return;
    if (state.models.some(m => m.id === outfit.model)) $('dw-model').value = outfit.model;
    updateInputLabel(!restorePrompt);
  }

  function bindPacks() {
    const dialog = $('dw-pack-dialog');
    const message = text => { $('dw-pack-message').textContent = text; };
    function render() {
      $('dw-pack-preview').innerHTML = packPreview ? '<b>' + esc(packPreview.name) + '</b><ul>' +
        packPreview.items.map(item => '<li>' + esc(CATS.find(cat => cat.key === item.category).label + ' · ' + item.name) +
          (item.constraints.length ? ' · ' + esc(item.constraints.map(rule => rule.key + '=' + rule.value).join('、')) : '') +
          '<div>' + esc(item.detail) + '</div></li>').join('') + '</ul>' : '';
      $('dw-pack-install').disabled = !packPreview;
      $('dw-pack-list').innerHTML = packs.map((pack, index) => `<section data-pack="${index}">
        <b>${esc(pack.name)}</b><small>${esc(pack.source)}</small>
        <button type="button" class="dw-btn" data-pack-action="enabled">${pack.enabled ? '停用' : '启用'}</button>
        <button type="button" class="dw-btn" data-pack-action="random">${pack.random ? '移出随机池' : '加入随机池'}</button>
        ${pack.previous ? '<button type="button" class="dw-btn" data-pack-action="rollback">回退版本</button>' : ''}
        ${pack.enabled ? pack.presets.map((preset, index) => `<button type="button" class="dw-btn" data-preset="${index}">穿上 ${esc(preset.name)}</button>`).join('') : ''}
      </section>`).join('');
    }
    function commit(next) {
      localStorage.setItem(PACK_KEY, JSON.stringify(next));
      packs = next;
      render();
      renderFusion();
      refreshOutfit();
    }
    async function preview(read) {
      packPreview = null;
      render();
      message('正在读取设计包…');
      try {
        const result = await read();
        packPreview = { ...window.DesignPacks.parse(result.text, CATS.map(cat => cat.key), TYPES), source: result.source };
        const existing = packs.find(pack => pack.source === packPreview.source && pack.id === packPreview.id);
        if (existing) {
          const oldItems = new Map(existing.items.map(item => [item.id, JSON.stringify(item)]));
          const newItems = new Set(packPreview.items.map(item => item.id));
          const added = packPreview.items.filter(item => !oldItems.has(item.id)).length;
          const changed = packPreview.items.filter(item => oldItems.has(item.id) && oldItems.get(item.id) !== JSON.stringify(item)).length;
          const removed = existing.items.filter(item => !newItems.has(item.id)).length;
          message(`新增 ${added} 项，变更 ${changed} 项，移除 ${removed} 项。更新后可回退到上一版本。`);
        } else message('确认启用后，条目会出现在对应槽位。默认关闭参与随机。');
      } catch (error) { message('读取失败：' + error.message); }
      render();
    }
    let reading = false;
    async function readOnce(read) {
      if (reading) return;
      reading = true;
      try { await preview(read); }
      finally { reading = false; }
    }
    $('dw-packs').onclick = () => { render(); dialog.showModal(); };
    $('dw-pack-close').onclick = () => dialog.close();
    $('dw-pack-fetch').onclick = () => readOnce(() => window.api.designReadPack($('dw-pack-url').value.trim()));
    $('dw-pack-file').onchange = event => {
      const file = event.target.files[0];
      event.target.value = '';
      if (file) readOnce(async () => {
        if (file.size > 300000) throw new Error('设计包超过大小限制');
        return { source: '本地设计包', text: await file.text() };
      });
    };
    $('dw-pack-install').onclick = () => {
      if (!packPreview) return;
      const index = packs.findIndex(pack => pack.id === packPreview.id && pack.source === packPreview.source);
      const next = packs.slice();
      const existing = next[index];
      const record = { ...packPreview, enabled: true, random: existing?.random ?? false };
      if (existing) {
        const { previous, ...prior } = existing;
        record.previous = prior;
        next[index] = record;
      } else next.push(record);
      try { commit(next); packPreview = null; render(); message('已启用设计包'); }
      catch (error) { message('保存失败：' + error.message); }
    };
    $('dw-pack-list').onclick = event => {
      const button = event.target.closest('button');
      if (!button) return;
      const index = Number(button.closest('[data-pack]').dataset.pack);
      const pack = packs[index];
      if (button.dataset.preset != null) {
        const preset = pack.presets[Number(button.dataset.preset)];
        const picked = Object.fromEntries(preset.items.map(id => {
          const item = pack.items.find(entry => entry.id === id);
          return [item.category, packItem(pack, item)];
        }));
        dialog.close();
        wearOutfit({ type: preset.type, picked, medium: $('dw-medium').value });
        return;
      }
      const action = button.dataset.packAction;
      const next = packs.slice();
      next[index] = action === 'rollback' ? { ...pack.previous, enabled: pack.enabled, random: pack.random } : { ...pack, [action]: !pack[action] };
      try { commit(next); message('设计包已更新'); }
      catch (error) { message('保存失败：' + error.message); }
    };
  }

  /* ---------- 事件绑定 ---------- */
  function bind() {
    bindPacks();
    window.bindDesignGallery((kind, item) => {
      state.cat = kind;
      state.picked[kind] = { id: 'gallery-' + item.source + '-' + item.id, name: item.name, detail: item.detail, image: item.image };
      refreshOutfit();
    });
    // 独立版：拼贴/反推为工作台专属页，这里改为隐藏入口，避免死链
    const collageBtn = $('dw-collage');
    if (collageBtn) collageBtn.hidden = true;
    const reverseBtn = $('dw-reverse-prompt');
    if (reverseBtn) reverseBtn.hidden = true;
    // dw-back 由 settings-ui.js 接管为「API 设置」入口，此处不再绑定跳转
    $('dw-theme').addEventListener('click', async () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      applyTheme(state.theme);
      try { await window.api.saveSettings({ theme: state.theme }); } catch (_) {}
    });
    $('dw-skin').addEventListener('click', () => {
      state.skin = !state.skin;
      try { localStorage.setItem('atlas.design.skin', state.skin ? 'on' : 'off'); } catch (_) {}
      renderPreview();
    });
    document.querySelectorAll('[data-view]').forEach(button => button.addEventListener('click', () => {
      state.viewport = button.dataset.view;
      document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('active', b === button));
      renderPreview();
    }));
    $('dw-grid').addEventListener('click', () => {
      state.grid = !state.grid;
      $('dw-grid').classList.toggle('active', state.grid);
      $('dw-grid').setAttribute('aria-pressed', String(state.grid));
      document.querySelector('.dw-stage').classList.toggle('no-grid', !state.grid);
    });
    $('dw-search').addEventListener('input', e => { state.search = e.target.value; renderOptions(); });
    $('dw-type').addEventListener('change', e => {
      state.type = e.target.value;
      renderSubjects();
      refreshOutfit();
    });
    $('dw-subject').addEventListener('change', () => { renderPreview(); buildPrompt(); });
    $('dw-medium').addEventListener('change', () => loadModels());
    $('dw-reference-toggles').addEventListener('change', e => {
      const input = e.target;
      state.excludedReferences = state.excludedReferences.filter(id => id !== input.value);
      if (!input.checked) state.excludedReferences.push(input.value);
      const toggles = $('dw-reference-toggles');
      toggles.dataset.signature = JSON.stringify(selectedReferences().map(ref =>
        [ref.id, ref.name, !state.excludedReferences.includes(ref.id)]));
      filterModels(false);
    });
    $('dw-fusion-add').addEventListener('click', () => {
      const style = optionsFor('styles').find(item => item.id === $('dw-fusion-style').value);
      if (!style || state.fusion.length >= 4 || state.fusion.some(part => part.style.id === style.id)) return;
      state.fusion.push({ style, weight: 50 });
      renderFusion();
    });
    $('dw-fusion-weights').addEventListener('input', e => {
      const part = state.fusion[Number(e.target.dataset.weight)];
      if (!part) return;
      part.weight = Number(e.target.value);
      updateFusion();
    });
    $('dw-fusion-weights').addEventListener('click', e => {
      const button = e.target.closest('[data-remove-style]');
      if (!button) return;
      state.fusion.splice(Number(button.dataset.removeStyle), 1);
      renderFusion();
    });
    $('dw-reference-choice').addEventListener('change', () => updateInputLabel(false));
    $('dw-model').addEventListener('change', () => updateInputLabel());
    $('dw-prompt').addEventListener('input', e => {
      $('dw-prompt-len').textContent = e.target.value.length + ' 字';
    });
    $('dw-add').addEventListener('submit', e => {
      e.preventDefault();
      const name = $('dw-skill-name').value.trim();
      const detail = $('dw-skill-detail').value.trim();
      if (!name || !detail) { showError('请填写技能名称与说明'); return; }
      const item = { id: 'custom-' + Date.now(), name, detail };
      const skills = { ...state.skills, [state.cat]: [...(state.skills[state.cat] || []), item] };
      try { localStorage.setItem(SKILL_KEY, JSON.stringify(skills)); }
      catch (err) { showError('技能保存失败：' + err.message); return; }
      clearError();
      state.skills = skills;
      state.picked[state.cat] = item;
      if (state.cat === 'styles') renderFusion();
      e.target.reset();
      refreshOutfit();
    });
    $('dw-extra').addEventListener('input', buildPrompt);
    $('dw-regen-prompt').addEventListener('click', buildPrompt);
    $('dw-generate').addEventListener('click', generate);
    $('dw-save').addEventListener('click', saveCurrent);
    $('dw-save-cancel').addEventListener('click', () => $('dw-save-dialog').close());
    $('dw-save-form').addEventListener('submit', e => {
      e.preventDefault();
      const name = $('dw-save-name').value.trim();
      if (!name) return;
      state.outfits.unshift({ ...currentOutfit(), name });
      saveOutfits();
      $('dw-save-dialog').close();
    });
    $('dw-my').addEventListener('click', () => { renderDrawer(); $('dw-drawer').hidden = false; });
    $('dw-drawer-close').addEventListener('click', () => { $('dw-drawer').hidden = true; });
    $('dw-drawer-mask').addEventListener('click', () => { $('dw-drawer').hidden = true; });
    $('dw-clear').addEventListener('click', () => {
      for (const { key } of activeCats()) delete state.picked[key];
      state.fusion = [];
      state.excludedReferences = [];
      renderFusion();
      renderCats(); renderOptions(); renderSlots(); renderPreview(); filterModels();
    });
    $('dw-random').addEventListener('click', () => {
      activeCats().forEach(c => {
        const previous = state.picked[c.key];
        const list = optionsFor(c.key, true).filter(item => {
          state.picked[c.key] = item;
          return !outfitConflict();
        });
        if (list.length) state.picked[c.key] = list[Math.floor(Math.random() * list.length)];
        else if (previous) state.picked[c.key] = previous;
        else delete state.picked[c.key];
      });
      renderCats(); renderOptions(); renderSlots(); renderPreview(); filterModels();
    });
    $('dw-open-result').addEventListener('click', e => {
      const p = e.currentTarget.dataset.path;
      if (p && window.api.canvasOpenResult) window.api.canvasOpenResult(p);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
