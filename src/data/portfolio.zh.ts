/**
 * Simplified Chinese prose overlay for project records.
 *
 * Contains ONLY prose. Numbers, metric values, stacks, URLs and media paths live in
 * `portfolio.config.ts`; any digit that appears here must also appear in the English
 * source field (checked by scripts/i18n.test.mjs). Arrays are index-aligned with the
 * English source after `claims.ts` patches.
 */
export interface ProjectZh {
  shortLine: string;
  domain: string;
  role: string;
  highlightMetric: string;
  metricLabel: string;
  overview: string;
  challenge: string;
  tradeoffs: string;
  ownership: string;
  architecturePoints: { title: string; detail: string }[];
  architectureFlow: string[];
  slideCaptions: string[];
  notes: string[];
}

export const PROJECTS_ZH: Record<string, ProjectZh> = {
  mylawatan: {
    shortLine: "多角色马来西亚旅游电商平台，QR 通行证按摊位范围核验。",
    domain: "全栈电商与 RBAC",
    role: "组长 · Vendor 与 Outlet 模块负责人",
    highlightMetric: "服务端 RBAC · Stripe Webhook",
    metricLabel: "覆盖 Customer、Vendor 与 Event Staff 的多角色 RBAC",
    overview:
      "面向马来西亚旅游的多角色平台，涵盖探索、预购和快闪活动，基于 Next.js App Router、Supabase（PostgreSQL + RLS）和 Stripe 构建。",
    challenge:
      "快闪活动的工作人员要能快速核验并兑换 QR 通行证，但不能接触 vendor 的结算款项，也不能访问相邻摊位，同时还要拦住重复兑换。",
    tradeoffs:
      "选择由服务端校验的 PostgreSQL RLS，而不是乐观的客户端缓存：多付出 ~40ms 的往返延迟，换来零重复兑换风险。",
    ownership: "组长，负责 Vendor 与 Outlet 管理模块（4 人 FYP 团队）。",
    architecturePoints: [
      {
        title: "按摊位授权的 Staff RBAC",
        detail: "邀请 token 经店主批准后，只授予对指定活动摊位的扫码和兑换权限。",
      },
      {
        title: "幂等 QR 与 Webhook 锁",
        detail: "PostgreSQL 行锁加上 Stripe webhook 幂等处理，防止重放和重复兑换。",
      },
      {
        title: "Vendor 多门店工作台",
        detail: "管理门店资料、30 天营收分析、促销退款和媒体引用检查。",
      },
      {
        title: "Playwright 与 Vitest 测试",
        detail: "自动化测试验证角色隔离、本地化，以及在一次性数据库上跑 migration 的安全性。",
      },
    ],
    architectureFlow: [
      "顾客预购",
      "签名摊位 QR 通行证",
      "Staff @zxing 扫码",
      "Supabase RLS 锁",
      "Vendor 钱包入账",
    ],
    slideCaptions: [
      "顾客探索门户 · 按州浏览目的地",
      "快闪活动目录 · 实时摊位预购",
      "Vendor 门户概览 · 30 天营收与销售分析",
      "兑换台 · 按摊位范围的 QR 与 Code 128 核验",
    ],
    notes: [
      "行锁会让热点行上的兑换串行执行；大型活动之前，我需要先对单个摊位的高峰排队做压测。",
      "核验按设计只在服务端进行，所以扫码必须联网；户外场地信号弱时，我目前还没有离线兜底方案。",
      "Stripe webhook 可能乱序到达；幂等处理能挡住重复，但对到达顺序的假设我还需要单独写测试。",
    ],
  },
  "hripcb-lab": {
    shortLine: "PCB 缺陷检测基准：用同一个冻结的 YOLOv8s 检测器比较预处理滤波。",
    domain: "计算机视觉与 YOLOv8",
    role: "CV 流水线负责人 · Streamlit 应用",
    highlightMetric: "0.9666 F1 · 179 次受控实验",
    metricLabel: "Gaussian（k=5, σ=1.0）处理后的验证集 F1；4 人团队共 179 次实验",
    overview:
      "受控的计算机视觉研究：在 1024px 下用同一个冻结的 YOLOv8s 检测器，针对六类 PCB 缺陷，对经典去噪和对比度滤波做基准测试。",
    challenge:
      "如果针对每种滤波分别重训检测器，在团队 179 组参数扫描中，训练本身的波动会和预处理质量混在一起。",
    tradeoffs:
      "团队全部 179 次实验都冻结 YOLOv8s 权重，不按滤波重训，从而单独测出预处理的真实影响。",
    ownership: "负责成员 1 的 Gaussian + BBHE 流水线，并开发了 Streamlit 评估应用。",
    architecturePoints: [
      {
        title: "冻结 YOLOv8s 评估协议",
        detail: "固定 imgsz=1024、conf=0.25、IoU=0.70 和 seed=42，test split 全程不动。",
      },
      {
        title: "Gaussian 与 BBHE 扫描",
        detail: "对 Gaussian 去噪（k 取 5、7、9）搭配 Bi-Histogram Equalization 做基准测试。",
      },
      {
        title: "信噪比与质量提升",
        detail: "Gaussian k=5、σ=1.0 让 F1 提升到 0.9666，mAP@50-95 提升到 0.5235，PSNR 为 55.54 dB。",
      },
      {
        title: "Streamlit 批量检查应用",
        detail: "支持单张 PCB 图像、批量 ZIP 压缩包、并排对比和 JSON 遥测数据。",
      },
    ],
    architectureFlow: [
      "1024px 原始 HRIPCB",
      "Gaussian (k=5, σ=1.0)",
      "冻结 YOLOv8s 模型",
      "6 类缺陷框",
      "PSNR / mAP 记录表",
    ],
    slideCaptions: [
      "YOLOv8s 实时激光扫描 · 5 处真实 Spurious Copper 检测",
      "Streamlit 参数与批量实验 · 团队共 179 次实验",
    ],
    notes: [
      "每次实验都用 seed 42，所以没有置信区间；F1 的提升我还需要换多个 seed 重新验证。",
      "PSNR 达到 55.54 dB 时，Gaussian 输出几乎不改变图像，所以部分提升可能落在实验之间的随机波动范围内。",
      "179 次实验由 4 人团队共同完成；我负责的是 Gaussian + BBHE 模块和 Streamlit 应用。",
    ],
  },
  mysumber: {
    shortLine: "三角色 Flutter 水电监测与漏水告警应用，AI 运行在 Supabase Edge Function。",
    domain: "Flutter 移动端与 Edge AI",
    role: "数据集、Admin 与 Edge AI 负责人",
    highlightMetric: "3 角色 Flutter · 客户端零密钥",
    metricLabel: "马来西亚水电基准数据集，客户端不存放任何 LLM 密钥",
    overview:
      "三角色（Admin、Worker、Customer）Flutter 移动应用，用于马来西亚水电用量对比、漏水异常告警和设备台账管理。",
    challenge:
      "在移动端安装包里直接调用 LLM API 会泄露服务商密钥；未经校验的 CSV 上传则会污染设施台账记录。",
    tradeoffs:
      "政府参考 CSV 以只读方式打包在设备端，基准图表可以即时显示；所有写操作都隔离在 Supabase Edge Function 之后。",
    ownership: "开发了设备数据集与 CSV 导入器、基准对比、Admin 仪表盘和 Edge Function AI。",
    architecturePoints: [
      {
        title: "服务端 Edge Function AI",
        detail: "Flutter 只发送 alert_id；Supabase Edge Function 校验 admin 角色后再调用 Groq。",
      },
      {
        title: "先预览后写入的 CSV 导入",
        detail: "写入数据库前，先校验 asset_tag 唯一性、外键以及 Static IPv4/IPv6 规则。",
      },
      {
        title: "全国基准偏差追踪",
        detail: "将家庭用水（m³）和用电（kWh）与马来西亚政府 CSV 数据对比。",
      },
      {
        title: "角色隔离的 Flutter 外壳",
        detail: "Admin、Worker 和 Customer 的导航相互分离，并由 widget 测试和安全回归测试验证。",
      },
    ],
    architectureFlow: [
      "智能电表遥测",
      "偏差检测器",
      "Supabase Edge Function",
      "Groq 根因分析",
      "3 角色移动端告警",
    ],
    slideCaptions: [
      "3 角色 Flutter 展示 · 移动端实机演示",
      "Customer 遥测与全国基准对比（m³ / kWh）",
      "Admin 漏水异常指挥台与 CSV 台账导入",
    ],
    notes: [
      "参考 CSV 打包在应用内，所以更新全国基准需要我发新版本，而不是刷新数据。",
      "Groq 给出的根因文字只是参考：LLM 可能出错，所以 admin 仍要先确认漏水再处理。",
      "所有写操作都走 Edge Function，会带来冷启动延迟，也让 Groq 的速率限制成为运行时依赖。",
    ],
  },
  "ecosec-constructguard": {
    shortLine: "云安全与碳排指挥中心，把配置错误和场景驱动的能耗浪费关联起来。",
    domain: "云安全与可持续性",
    role: "全栈架构师 · ImagineHack 2026",
    highlightMetric: "URES 引擎 · HILTI 赛道",
    metricLabel: "基于场景数据的统一风险-能耗评分（0.6 安全 + 0.4 碳浪费）",
    overview:
      "为 ImagineHack 2026（HILTI 赛道）开发的云安全与能耗指挥中心，把安全发现和可避免的 CO₂ 浪费合并成统一风险-能耗评分（URES）。",
    challenge:
      "云配置错误和闲置 GPU 节点在下班后仍持续耗电；但如果在工作时间盲目自动修复，又会打断工地的业务负载。",
    tradeoffs:
      "使用由场景 JSON 加载的内存状态图，配合实时 FastAPI 中间件，让攻击更新结果确定，延迟保持在 sub-50ms。",
    ownership: "共同设计 URES 评分、Duty-Mode 引擎、FastAPI 攻击中间件和 React 仪表盘。",
    architecturePoints: [
      {
        title: "统一风险-能耗评分 URES",
        detail: "以 0.6 安全权重和 0.4 能耗权重组合，并乘以新加坡电网碳排系数。",
      },
      {
        title: "上班 / 下班情境引擎",
        detail: "惩罚系数从上班时的 0.8×/0.5× 调到下班时的 1.5×/2.0×，用来标出夜间浪费。",
      },
      {
        title: "三级修复闸门",
        detail: "把事件分为 AUTO_EXECUTE、PENDING_APPROVAL（移动端 Face ID）和 NEVER_AUTO。",
      },
      {
        title: "FastAPI 实时洪泛中间件",
        detail: "面对 300 线程的攻击模拟器，检测并限流 >150 req/10s 的 HTTP 洪泛。",
      },
    ],
    architectureFlow: [
      "云与洪泛传感器",
      "Duty Mode 系数",
      "URES 评分引擎",
      "3 级策略闸门",
      "React 指挥中心",
    ],
    slideCaptions: [
      "URES 评分与攻击模拟演示",
      "能耗与碳排监测 · 场景驱动的云浪费遥测",
    ],
    notes: [
      "遥测数据来自场景 JSON，而不是真实的云 API：它演示的是评分逻辑，不是生产环境的数据接入。",
      "状态存在内存里，洪泛限流也按进程计算；重启会清空状态，横向扩展需要共享存储。",
      "0.6 / 0.4 的权重是我们为黑客松手动设定的，没有用真实事件数据校准过。",
    ],
  },
  truebites: {
    shortLine: "马六甲美食探索与路线规划，AI 从视频提取的内容须经人工审核。",
    domain: "应用 AI 与地理空间 Web",
    role: "AI 内容流水线负责人",
    highlightMetric: "Whisper + Groq · PostGIS 地图",
    metricLabel: "TikTok 与 YouTube 美食 vlog 经人工把关的 AI 队列处理",
    overview:
      "马六甲美食探索与路线规划平台，结合 PostGIS 空间查询、Haversine 距离排序、Google Directions，以及把视频转成 vendor 资料的 AI 导入流水线。",
    challenge:
      "TikTok 和 YouTube 的美食 vlog 里有大量口语和不完整的地址；直接自动发布 LLM 输出会把地图坐标写错。",
    tradeoffs:
      "无论 LLM 置信度多高，都不允许自动发布到地图：用短暂的 admin 审核延迟，换来经过核实的坐标。",
    ownership: "负责 AI 内容处理流水线、Community Suggestions 和 Admin 批量审核（6 人团队）。",
    architecturePoints: [
      {
        title: "yt-dlp + Whisper + Groq",
        detail: "从 TikTok/YouTube 链接提取音频，再通过 Groq 解析成结构化的 vendor 草稿。",
      },
      {
        title: "人工把关审核队列",
        detail: "AI 生成的 vendor 草稿停在 pending_review，直到 admin 核实坐标并批准。",
      },
      {
        title: "PostGIS 与 Haversine 路线",
        detail: "按 Haversine 距离对 302 个马六甲地点排序，并通过 Google Directions 计算实时道路 ETA。",
      },
      {
        title: "无密钥 GitHub Actions CI",
        detail: "每个 pull request 都会运行后端和前端单元测试，并做构建验证。",
      },
    ],
    architectureFlow: [
      "TikTok / YouTube URL",
      "yt-dlp + ffmpeg 音频",
      "Whisper + Groq JSON",
      "Admin 审核队列",
      "PostGIS 路线地图",
    ],
    slideCaptions: [
      "马六甲美食探索 · 精选本地店家",
      "PostGIS 与 Haversine 路线规划 · 道路 ETA 视图",
      "人工把关的 AI 审核队列 · Vendor 审核",
    ],
    notes: [
      "审核只有单一的 admin 队列，发布速度的上限就是一个人核实坐标的速度。",
      "平台改版时 yt-dlp 就会失效，所以我需要监控导入流程，它也受服务条款限制。",
      "Haversine 按直线距离排序；只有 Directions 调用才反映真实道路距离。",
    ],
  },
  "tarumt-chatbot": {
    shortLine: "离线 Keras 神经网络校园助手，覆盖 50 个意图，支持模糊拼写纠错。",
    domain: "NLP 与深度学习",
    role: "独立 ML 与桌面端开发",
    highlightMetric: "93.10% 5 折 CV 准确率",
    metricLabel: "50 个 TAR UMT 设施意图上的 5 折交叉验证准确率",
    overview:
      "面向 TAR UMT 吉隆坡校区的离线桌面校园助手，基于 TF-IDF 向量化、经过调优的 Keras Deep Neural Network（覆盖 50 个设施意图）和模糊拼写纠错。",
    challenge:
      "学生问校园设施时，输入通常很短、错字多；而同步的模型推理会卡住桌面 UI 线程。",
    tradeoffs:
      "选择 TF-IDF + 小型 MLP，而不是几 GB 大小的本地 LLM，让模型能在学生笔记本的 CPU 上离线即时运行。",
    ownership: "独立完成：整理 50 个意图的 TAR UMT 数据集，跑 5 折基准测试，并开发桌面应用。",
    architecturePoints: [
      {
        title: "调优 [256→128→64] DNN",
        detail: "Dropout [0.5/0.4/0.3] 加 label smoothing 0.1，以 93.10% CV 准确率优于 SVM 和 Naive Bayes。",
      },
      {
        title: "difflib 模糊纠错",
        detail: "在 TF-IDF 向量化之前，先修正拼错的校园设施名称。",
      },
      {
        title: "50 个已核实意图",
        detail: "涵盖 TAR UMT Arena、屋顶 FIFA 球场、Clubhouse 奥林匹克泳池、CITC 实验室和 24/7 保安。",
      },
      {
        title: "非阻塞工作线程",
        detail: "TensorFlow 推理不占用 Tkinter 主事件循环，桌面响应保持在 sub-15ms。",
      },
    ],
    architectureFlow: [
      "学生提问",
      "difflib 拼写纠错",
      "TF-IDF N-Gram 向量",
      "Keras DNN Softmax",
      "桌面 UI 回复",
    ],
    slideCaptions: ["多轮校园问答 · difflib 拼写纠错 + Keras DNN"],
    notes: [
      "超出范围的问题需要置信度阈值和兜底回复，否则会被归到 50 个意图里最接近的那个。",
      "校园信息写在训练数据里，设施一有变化，回答就会过时。",
      "在手工整理的小数据集上做交叉验证，如果同一问题的不同问法被分进不同 fold，结果可能偏乐观。",
    ],
  },
  "obesity-prediction": {
    shortLine: "Lumina Health 交互式风险预测，在不泄露 BMI 的前提下比较四种树模型。",
    domain: "应用机器学习",
    role: "ML 建模与 Streamlit 应用",
    highlightMetric: "87.23% RF · 86.52% LightGBM",
    metricLabel: "去除泄露后的 Random Forest 测试准确率，覆盖 7 个 WHO 肥胖等级",
    overview:
      "交互式健康风险评估门户（Lumina Health Analytics），在 2,111 条生活方式记录上比较 Decision Tree、Random Forest、XGBoost 和 LightGBM。",
    challenge:
      "如果保留 Height 和 Weight，树模型会直接记住 BMI 的计算公式，而不是学习可以改变的行为习惯。",
    tradeoffs: "放弃几乎完美地重建 BMI 公式，让预测反映饮食、运动和生活方式上的信号。",
    ownership: "负责特征泄露审查、模型序列化和 Lumina Health Streamlit 界面（4 人团队）。",
    architecturePoints: [
      {
        title: "严格去除 BMI 泄露",
        detail: "删除 Height、Weight 和 SMOKE，让分裂依靠剩下的 13 个问卷特征，而不是 BMI 公式。",
      },
      {
        title: "四模型树基准",
        detail: "比较 Random Forest（87.23%）、LightGBM（86.52%）、XGBoost（84.16%）和 Decision Tree（73.52%）。",
      },
      {
        title: "序列化编码流水线",
        detail: "把 ordinal/label 编码器和模型元数据 JSON 打包进 Lumina Health Streamlit 应用。",
      },
    ],
    architectureFlow: [
      "13 项问卷输入",
      "Ordinal 编码器",
      "4 模型树集成",
      "7 类概率",
      "习惯行动计划",
    ],
    slideCaptions: [
      "Lumina Health 实时演示 · 4 模型风险预测",
      "全模型对比 · Random Forest（87.23%）、LightGBM、XGBoost 与 DT",
    ],
    notes: [
      "性别、年龄和家族史仍在模型里，所以并不是每个输入都是用户能改变的习惯。",
      "准确率是在单个公开问卷数据集上测得的，不应理解为临床表现。",
      "置信度接近 50% 的预测，我应该明确提示不确定性，并附上健康免责声明。",
    ],
  },
  "tarumt-library": {
    shortLine: "从零实现的 Java 17 图书馆引擎，基于自定义 HashMap 和 LinkedList ADT。",
    domain: "数据结构与 OOP",
    role: "借阅与预约模块负责人",
    highlightMetric: "自定义 HashMap 与 LinkedList ADT",
    metricLabel: "哈希桶平均查找复杂度，不引入任何 java.util",
    overview:
      "基于角色的 Java 17 图书馆管理控制台应用，完全运行在手写的 HashMap、LinkedHashMap 和双向 LinkedList ADT 上，数据持久化到 .dat 文件。",
    challenge:
      "在不引入 java.util 集合的前提下，让数千条记录中的图书、用户和借阅查找达到平均 O(1)。",
    tradeoffs:
      "自己实现哈希桶链地址法，必须严格遵守 hashCode/equals 约定，换来平均 O(1) 的查找，而不是线性扫描列表。",
    ownership: "负责借阅与预约子系统，涵盖 UI、controller、自定义 ADT 查询和 DAO 持久化。",
    architecturePoints: [
      {
        title: "手写泛型 ADT",
        detail: "实现 ADTInterface、LinkedList、Node、HashMap 和 LinkedHashMap，用链地址法处理冲突。",
      },
      {
        title: "Boundary / Controller / DAO",
        detail: "把 CLI 菜单与业务规则、.dat 平面文件持久化解耦，缺少数据时自动填充种子数据。",
      },
      {
        title: "借阅与逾期罚款引擎",
        detail: "开发 BorrowBookUI、ReturnBookUI 和 SearchBorrowUI，处理库存、14 天到期日和罚款。",
      },
    ],
    architectureFlow: [
      "BorrowBookUI CLI",
      "BorrowingController",
      "自定义 HashMap<K,V>",
      "双向 LinkedList<T>",
      "二进制 .dat DAO",
    ],
    slideCaptions: [
      "借还书管理 · 自定义 HashMap 与 Top 5 热门图书",
      "当前借阅与逾期罚款台账 · LinkedList ADT DAO",
    ],
    notes: [
      "二进制 .dat 文件不支持事务和并发访问；写入中途崩溃可能损坏文件。",
      "哈希查找平均是 O(1)，最坏是 O(n)，所以 hashCode 的质量和扩容策略很关键。",
      "序列化的 .dat 文件和类版本绑定，我修改模型类时需要额外的迁移步骤。",
    ],
  },
  "homez-ecommerce": {
    shortLine: "PHP 8 与 MySQL 家电商城，按角色分离认证，支持 Stripe 结账。",
    domain: "全栈电商",
    role: "用户管理模块负责人",
    highlightMetric: "PHP 8 PDO · PHPMailer · Stripe",
    metricLabel: "规范化的 MySQL PDO 关系型 schema，会话按角色隔离",
    overview:
      "家电电商前台与多角色管理后台，基于 PHP 8、MySQL PDO、Stripe Embedded Checkout 和 Google reCAPTCHA 构建。",
    challenge: "在不用框架的情况下，做好干净的会话认证、SMTP 密码找回和角色分离。",
    tradeoffs: "保持模块化的原生 PHP 8 + PDO，不引入重型 ORM 依赖，部署到 LAMP 时无需额外配置。",
    ownership: "负责用户管理与认证模块，覆盖 customer 和 admin 角色（5 人团队）。",
    architecturePoints: [
      {
        title: "参数化 MySQL PDO 查询",
        detail: "注册、登录、商品筛选和资料更新全部使用 prepared statement。",
      },
      {
        title: "PHPMailer 令牌找回",
        detail: "发送有时效的 SMTP 密码重置链接，并配合 Google reCAPTCHA 校验。",
      },
      {
        title: "三角色会话守卫",
        detail: "把 Customer 购物车、Product Manager 库存管理和 Super Admin 治理权限相互隔离。",
      },
    ],
    architectureFlow: [
      "认证 + reCAPTCHA",
      "PHP 8 角色守卫",
      "MySQL PDO 查询",
      "PHPMailer 重置流程",
      "Stripe 结账",
    ],
    slideCaptions: [
      "商城目录演示 · PHP 8 + MySQL PDO",
      "家电商品详情与库存校验 · PHP 8 + MySQL PDO",
    ],
    notes: [
      "没有框架，安全控制都要手动接上；CSRF token、会话 ID 轮换和登录限流是我下一步要审查的项目。",
      "重置链接的安全性取决于 token：存储时哈希、一次性使用、短时效，这几点我还要专门审查。",
      "项目没有线上部署，所以商城只能通过录制的演示素材来展示。",
    ],
  },
};
