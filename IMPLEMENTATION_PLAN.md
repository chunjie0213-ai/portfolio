# IMPLEMENTATION_PLAN — Portfolio 3D 重构（Phase 1 定稿，待你确认）

> 状态：**Implemented on branch（2026-11-30，按推荐默认值 D1–D6 执行；未 commit、未 push）**　·　日期：2026-11-30　·　分支：`feat/threejs-redesign`（基于 `main@01c9fd9`）
> 依据：4 份 subagent 报告（原文在 [`docs/planning/phase1/`](docs/planning/phase1/)）+ 我本人对 avatar 素材与 config 的复核。
> 说明：Subagent 1–3 并行执行；Subagent 4（对抗式评审）必须读前三份产出，所以在它们完成后才运行。

---

## 0. 一页结论（TL;DR）

| 项 | 决定 |
|---|---|
| 世界观 | **HALF-RENDERED／半渲染**：你是"一半潮玩、一半引擎"的工程师。整个网站就是一个正在渲染中的展厅——角色、项目展台、交互全部围绕"渲染完成 / 透视引擎内部"这个动作展开。 |
| 核心签名动作 | ① **The Seam（渲染缝）**：琥珀色扫描缝把线框半身"渲染"成实体，悬停时缝重新打开、露出引擎内部；② **Pose FSM**：卡通角色是全站的反馈声音；③ **Guard-Moment 展台**：每个项目一个"它要防住的那一刻"；④ **⌘K 控制台**：10 秒直达任何项目 / 技术栈 / 联系方式。 |
| 架构原则 | **DOM-first, WebGL-enhanced**：所有文字、链接、数据都是真实 DOM；Three.js Canvas 是懒加载的增强层。没有 WebGL 也是一个完整、好看的网站（这是"绝不白屏"的根本保证）。 |
| 色彩 | 底色 Navy `#0E1728`（与 avatar 图片背景完全一致）+ 唯一强调色 **Solder Amber `#FF8A3D`**（7.64:1 对比度，已复算）。Cyan 只存在于角色图与线框内部，不进入 UI。 |
| 字体 | **Mona Sans**（Variable，wdth 75–125 / wght 200–900，Google Fonts 已验证可用）+ **JetBrains Mono**；中文用系统字体栈，不下载 CJK webfont。 |
| 技术栈增量 | `three@0.187.0`、`@react-three/fiber@9.8.2`、`@react-three/drei@10.7.9`、`maath@0.10.8`、`zustand@5.1.0`、`@playwright/test@1.65.1`（dev）。**移除** `gsap`、`@gsap/react`、`lenis`、`lottie-web`。 |
| 交付路线 | Phase 0 Spike → Phase 1 DOM Shell（零 WebGL 也可上线）→ Phase 2 The Seam → Phase 3 Stages（MVP 终点）→ Phase 4 Stretch。**每个 Phase 都必须跑通全部测试门禁，可以在任何 Phase 停下并保持可发布状态。** |
| 需要你拍板 | 见 §12（6 个决定，其中 D2「后期处理」与 D3「指标诚信」最关键）。 |

---

## 1. 现状审计（事实，不是假设）

**Git / 环境**
- 仓库：`chunjie-portfolio`（remote `chunjie0213-ai/portfolio`），`main` 只有 1 个 commit `01c9fd9`。已切出 `feat/threejs-redesign`，`main` 零改动。
- `public/avatar/` 目前是 **untracked**（10 张 1024² JPEG，99–182 KB）。你说的默认图 `image.jpeg` 在磁盘上**已经叫 `avatar-idle.jpeg`**，无需再改名。
- Node v26.4（原生运行 TS type-stripping，`node --test` 可直接 import 纯 `.ts` 模块）。
- 当前首屏 JS ≈ **257 KB gzip**（实测 `dist/`）：motion-vendor（gsap + lenis + framer-motion）97.5 KB、lottie 46.8 KB。

**数据（全部保留，单一事实来源 `src/data/portfolio.config.ts`）**
- 9 个项目，slug 冻结：`mylawatan`、`hripcb-lab`、`mysumber`、`ecosec-constructguard`、`truebites`、`tarumt-chatbot`、`obesity-prediction`、`tarumt-library`、`homez-ecommerce`。
- 路由必须兼容：`/`、`/projects`（+ `/archive` 别名）、`/about`、`/work/:slug`、404。
- 媒体：23 张 `.webp` 截图 + 7 个 `.mp4` demo，**全部存在，无缺失**。Chatbot 与 Library 没有视频；没有任何项目有 live URL。
- 每个项目的 `architectureFlow` **都恰好 5 个节点**（已逐个验证）→ 可以免费生成每个项目独有的 3D 流程轨道。
- 现有测试 `npm test` 15/15 通过；但其中多处断言读取旧组件 / Lottie 源码（test.mjs:8-16, 42-77, 217-227, 248-256, 269-284），旧 UI 删除后需**改写而不是删除**。

**Avatar 素材（我与 3 个 subagent 分别实际查看过图片）**
- 10 张全部 1024²、**像素级对齐 (0,0)**、底座居中 x≈511、不裁切。背景是近纯色 navy `#0E1728`，y≈830 以下渐变到 `#15273D`。
- **不能做 luma / chroma key**：黑发亮度 ≈0.00，比背景（0.08–0.15）还暗，key 会把头发、眼镜框、手表一起抠掉。
- 发光立方体、粒子、全息 UI **已烘焙在每张图里** → 场景里绝不能再叠加同位置的 3D 立方体 / 粒子光晕 / 全局 Bloom，否则会"双重发光"。
- `avatar-wireframe` **只有右半身是线框**（沿脸部中线分割），左半身与 idle 差异仅 4.3/255 → 光标"X 光透视"若不处理，左半边会毫无效果。
- `avatar-coding` 的全息屏上有 AI 生成的**乱码伪代码**（可读出 "private void battlsomtse.programin…"），面试官放大会看到 → **不使用**。
- `avatar-surprised` 是跳跃姿势，腿部差异大 → 只能硬切 + 短闪，不能溶解。

---

## 2. 世界观：HALF-RENDERED／半渲染

**一句话**：一个治愈系潮玩角色站在一座"渲染中的展厅"里——他一半是亲手捏出来的玩具，一半是还没渲染完的线框引擎。访客的每一次交互，都是在"完成渲染"或"透视引擎内部"。

**访客体验**
1. **前 10 秒**：页面以**文字**抵达——超大号 "Tan Chun Jie"（Mona Sans 宽体，极端尺度对比）、角色定位一行、9 个项目的编号索引、技术栈、邮箱，**第一帧就是真实 DOM**。右侧展柜（vitrine）里，角色以"半渲染"状态站立；一道琥珀色 seam 从中线扫向右侧，900ms 内把线框半身"渲染完成"，`welcome` 招手。这是全站**唯一一次不请自来的动画**。
2. **浏览中**：原生滚动，不劫持。每个 section 是一个"定镜"（held shot），一屏只有一个主角。悬停项目索引行 → seam 重新打开露出引擎，角色切到 `presenting`，展柜内同步出现该项目的 3D 展台预览（借鉴 R09 lumos 的 index row + sticky preview 原理，但预览是活的 3D 展台）。
3. **打开项目**：DOM 案例页**瞬间出现**；相机在 ≤700ms 内离开展柜（展柜缩到页边，形成尺度反差），落到该项目的专属展台：底座 + 真实截图 + 5 节点流程轨道，然后播放一次"Guard Moment"——这个项目存在的意义：它要防住的那件事。

**为什么这个方向**（对标与差异化）
- Subagent 1 的调研：2024–2026 年可验证的 Awwwards / FWA 获奖作品中，**没有一个使用"预渲染 2D 自我角色 × 实时 WebGL 引擎"作为主角** → 这是空白生态位。
- 借鉴原理而非外观：joshw.io（R06，光标即光源揭示雕塑）→ 我们的 Seam；yinger.dev（R11，体素塔拆解/重组）→ 引擎内部被看见；string-tune（R12，角色作为引导者）→ Pose FSM；Killian Herzer / Pacôme Pertant（2026，List ↔ 3D 双视图，默认列表）→ DOM index 为主、3D 为增强。
- 刻意避开：navy + cyan "AI 全息"陈词滥调、紫蓝渐变、Bento、全站滚动渐显、可驾驶的游戏世界（招聘官没时间玩）。

---

## 3. 信息架构与布局

| 路由 / 区块 | DOM 内容（主角） | 3D 层（增强） | 角色 Base Pose |
|---|---|---|---|
| `/` Lobby（Hero） | 超大姓名 + 定位 + 实习窗口 + 邮箱 CTA | 展柜 + 角色 + 启动 Seam | `welcome` → `idle` |
| `/` #work（Index） | 9 个项目编号索引行（标题 / 角色 / 栈 / 年份），Tier 1 在前 | 悬停行 → 展柜内显示该项目展台缩略预览 | `presenting` |
| `/` #stack | 技术栈表（**由各项目 `primaryStack` 推导**，每个技术可点回项目） | 镜头保持，角色 `thinking` | `thinking` |
| `/` #contact | 超大邮箱 + 一键复制 + GitHub / LinkedIn / 电话 | 角色正对镜头 | `idle`（复制成功 → `celebrate`） |
| `/projects`、`/archive` | 全部 9 个项目的密集表格视图（可筛选） | 无 3D 或静止展柜 | `thinking` |
| `/about` | 个人简介、Recognition、贡献者信息 | 展柜特写 + 可拖拽 Seam | `idle`（Seam 可交互） |
| `/work/:slug` | 案例研究：Overview → Architecture Flow → Engineering Strengths → Trade-offs & Limitations → 真实媒体 → 团队贡献 → 链接 | 该项目专属展台 + Guard Moment | `presenting` |
| 404 | 文案 + 返回链接 | 角色 `surprised`（彩蛋式） | `surprised` |

**布局要点**：桌面端 12 栅格，Hero 姓名占 7 栏、展柜 5 栏；移动端（390px）展柜在上（高 46svh）、姓名在下，绝不横向溢出。所有区块 `section[aria-labelledby]`，每个路由一个 `<h1>`，路由切换后焦点移到 `<h1>`。

---

## 4. 视觉语言

**色彩 Token**（定义在 `:root`，单一来源）

| Token | 值 | 角色 |
|---|---|---|
| `--bg` | `#0E1728` | 页面 + Canvas clear color + 展柜后墙（与图片背景一致，实现无缝融合） |
| `--bg-floor` | `#15273D` | 下方雾化渐变（仅此一处渐变，取自图片实测值） |
| `--ink` | `#E8ECF2` | 正文 |
| `--ink-muted` | `#8A96AB` | 次要文字（≈6:1） |
| `--accent` | `#FF8A3D` Solder Amber | Seam、焦点环、激活行、链接、Guard Moment 闪光。色相 ~24° 与 navy ~219° 互补；对比度 7.64:1 |
| `--line` | `rgba(232,236,242,0.10)` | 细分割线 |

- 不渲染 config 中的 `ambientGlow`（6 个 emerald + orange/sky/indigo，彩虹化会破坏单一强调色）。字段保留不删。
- 没有 glow 滥用、没有 shadow soup：光只来自 Seam 与 Guard Moment。

**字体**
- **Mona Sans**（Google Fonts，2026-11-30 实测 HTTP 200）：姓名与大数字用 `wdth 125 / wght 800`；正文 `wdth 100 / wght 400`。
- **JetBrains Mono**：流程节点、技术标签、元数据、引擎读数。指标使用 `tabular-nums`。
- 移除 Plus Jakarta Sans（3 → 2 个字族）。
- **中文**：`:lang(zh-Hans)` 使用 `PingFang SC, Hiragino Sans GB, Microsoft YaHei, Noto Sans CJK SC, Source Han Sans SC`；标题 600 字重、`letter-spacing: 0`、行高 +0.1、`line-break: strict`。不下载 CJK webfont（几 MB，会造成 FOUT）。

**动效语法（Motion Grammar）**

| 类型 | 时长 / 曲线 |
|---|---|
| 按压 / 悬停 | 120ms |
| UI 进入 / 退出 | 220ms `cubic-bezier(0.22,1,0.36,1)`；退出为 0.7× 时长 `cubic-bezier(0.4,0,1,1)` |
| Pose 溶解 | 450ms（noise dissolve + 琥珀边缘） |
| Seam 启动 | 900ms；悬停 Seam ≈350ms damp |
| 相机移动 | 感知 ≤700ms（`maath` critically-damped，可随时打断） |
| Guard Moment | ≤1.6s，只播一次，然后定格 |

**永不动画**：正文、标题、指标数值（禁止 count-up）、邮箱、导航、滚动位置、布局（CLS 0）；**没有滚动渐显**——内容加载即在。唯一的循环是 Lobby 中 ≤0.4% 的"呼吸"，离屏暂停。
**Reduced Motion**：所有移动改为 ≤150ms 透明度切换，Seam 变成静态分屏，`frameloop='demand'`。

---

## 5. 卡通角色资产与 FSM

**选用 9 / 10 张**（全部保留原文件名，不改动原图）

| Pose | 用途 | 转场 |
|---|---|---|
| `avatar-idle` | 默认、LCP 候选（`<link rel=preload fetchpriority=high>`） | — |
| `avatar-wireframe` | The Seam 的"引擎内部"层（只与 idle 配对） | Seam mask |
| `avatar-welcome` | 首次加载招手 | 溶解 |
| `avatar-presenting` | 悬停项目 / 打开项目 | 溶解 |
| `avatar-thinking` | ⌘K 打开、Stack、Archive | 溶解 |
| `avatar-celebrate` | 复制邮箱 / 点击联系方式成功 | 溶解 + 琥珀闪 |
| `avatar-headphones` | 开启声音（与音效开关联动，按你的要求保留） | 溶解 |
| `avatar-coffee` | 无操作 25s → AFK | 慢溶解 800ms |
| `avatar-surprised` | 彩蛋：1.5s 内连点角色 4 次；404 页 | **硬切** + 120ms 色差闪（腿部不对齐，不能溶解） |
| ~~`avatar-coding`~~ | **不使用**：全息屏上有可读的乱码伪代码 | — |

**FSM 设计**（纯 TS，`src/state/avatarMachine.ts`，无依赖，可单元测试）
- 纯函数 `transition(state, event, now)`；状态包含 `pose`、`base`（反应结束后回到的姿势）、`lockedUntil`、`lastActivity`、`clicks[]`、`sound`、`wireframe`。
- 优先级：**Route > Palette > 瞬时反应（celebrate / surprised）> Section > AFK > Idle**。反应锁定期间不被打断。
- 事件：`BOOT`、`SECTION`、`PROJECT_OPEN`、`PALETTE_OPEN/CLOSE`、`AVATAR_CLICK`、`CONTACT_ACTION`、`SOUND`、`ACTIVITY`、`TICK`。
- 单一 1s `TICK`（标签页隐藏时暂停），无散落的 `setTimeout` → Playwright `page.clock` 可快进测试。
- Guard：`wireframe = pose === 'idle'`（线框图只与 idle 像素对齐）。
- **A11y 镜像**：DOM `<img data-avatar-state={pose} alt={t(...)}>` 永远存在——tier=static 或 Canvas 未就绪时可见，否则视觉隐藏但保留占位。不使用 `aria-live`（避免噪音）。Canvas `aria-hidden="true"`。

**The Seam（解决"线框只有右半身"的问题）**
- 不用"光标圆形透镜"（左半边会毫无效果）。改为**一条琥珀色竖缝**：mask 在 shader 中被 clamp 到 `uv.x ≥ 0.5`，只在线框真实存在的区域打开。
- 启动：缝从 x=0.50 扫到 0.78（900ms），线框半身被"渲染"成实体。
- 悬停展柜 / 项目行：缝重新打开为 damped 宽度，鼠标 Y 驱动缝内的扫描带；缝边缘带 1–2px 的 RGB 偏移（色差在材质内完成，不需要后期处理）。
- 触屏：长按展柜打开；Reduced Motion：静态分屏 + 可拖拽手柄（`/about` 页）。

**Texture 策略**：每张 1024² ≈ 4 MB VRAM（无 mipmap）。LRU 缓存最多 4 张常驻 GPU（当前 / 下一个 / wireframe / 预取 1），`generateMipmaps=false`，空闲时 `gl.initTexture()` 预上传，避免溶解当帧卡顿。不用 drei `useTexture`（全局缓存永不释放）。

---

## 6. 3D 场景与 Shader 架构

**加载策略**
- `main.tsx` → DOM shell（路由、所有内容、⌘K、i18n、声音开关、`<img>` 角色）即时渲染。
- `const Experience = lazy(() => import('./three/Experience'))`，在首帧之后 `requestIdleCallback` 挂载，且仅当 `tier !== 'static'`。
- `src/three/` 是**唯一**允许 value-import `three` / `@react-three/*` 的目录，由单元测试强制。

**Canvas**（全站唯一、常驻于路由动画之外、永不因路由卸载）
- `position: fixed; inset: 0; height: 100lvh`，`eventSource=#root`（DOM 保留原生滚动和点击）。
- `gl={{ antialias:false, alpha:false, stencil:false, powerPreference }}`，clear color = `--bg`，CSS 背景同色 → 任何一帧都不会白屏/黑屏。
- 首帧渲染后才淡入 Canvas；在此之前 DOM `<img>` 占据同一位置，无缝交接。
- `frameloop`：可见且非 reduced motion → `always`；reduced motion → `demand`；标签页隐藏 / Quick View / 全屏浮层 → `never`。所有 `useFrame` 的 `delta` 夹到 ≤1/30。
- 不启用 `shadows`。

**场景树**
```
<Experience>
  <CameraRig/>            // IntersectionObserver 选定镜位 → CatmullRom 轨道上 damped 移动
  <Vitrine>               // 展柜：后墙=--bg，地面雾化到 --bg-floor；不允许任何几何体穿过角色平面
    <AvatarPlane/>        // S1 AvatarMaterial
  </Vitrine>
  <StageHost slug/>       // 当前 ±1 镜位的项目展台懒挂载，>2 卸载并 dispose
    <StageKit>            // 底座 + 干净屏幕（正确宽高比）+ 5 节点流程轨道（来自 architectureFlow）
      <GuardMoment/>      // 每项目 1 个专属道具（纯 primitive，无 GLTF）
    </StageKit>
  <PerfBridge/>           // PerformanceMonitor + renderer.info → window.__perf（?debug）
</Experience>
```

**Shader 清单**

| # | Shader | 作用 | 成本 |
|---|---|---|---|
| S1 | `AvatarMaterial` | Pose noise-dissolve（琥珀边缘）、The Seam mask（clamp x≥0.5）+ 扫描带、缝边缘 RGB 偏移、SDF 边缘羽化融入 `--bg`、idle 红通道 ≈4 单位归一化、`toneMapped:false` | 3–4 次采样 + value noise，所有档位 |
| S2 | `ScreenMaterial` | 展台屏幕：真实截图 + 打开时的 280ms 块状 glitch 揭示（之后完全干净，截图是证据，不加常驻扫描线） | 便宜 |
| S3 | `FlowRailMaterial` | 5 节点轨道：数据包沿轨道移动的发光段（SDF 线 + 时间偏移） | 便宜 |
| S4 | `GuardFlash` | Guard Moment 的琥珀色冲击 / 拒绝闪光（加法混合，局部） | 便宜 |
| S5（Stretch） | `ShardBurst` | 粒子解体 / 重组：从角色非背景像素采样 2–4k 个 GPU 点，用于 `surprised` 彩蛋与 Seam 打开瞬间 | 填充率受限，仅 high 档 |

**后期处理（Post-Processing）——需要你拍板（见 §12 D2）**
- 你的原始要求包括 Selective Bloom / Chromatic Aberration / Glitch。评审结论是：**角色图本身已烘焙大量 cyan 发光，全局 Bloom 会双重发光；EffectComposer 还会带来 40–60 KB gz、`three <0.188` 版本锁和 iOS 显存压力。**
- **我的建议**：MVP 中这三种效果**全部在材质内实现**（Seam 边缘色差、屏幕 glitch 揭示、Guard Flash 的局部发光），视觉上达到同样目的、零 composer 成本。`@react-three/postprocessing` 作为 Phase 4 选项，仅 high 档、仅在 Spike 证明预算有余并做 A/B 截图对比后再加。

**质量分级（Tier）**

| | high | medium | low | static |
|---|---|---|---|---|
| Canvas | ✓ | ✓ | ✓ | ✗（DOM `<img>` + CSS 交叉淡入） |
| DPR | [1,2]（触屏 ≤1.5） | [1,1.5] | 1 | — |
| 展台挂载 | ±1 | ±1 | 仅当前 | — |
| ShardBurst（Stretch） | ✓ | ✗ | ✗ | ✗ |
| 指针视差 / Seam 悬停 | ✓ | ✓ | 仅长按 | 静态分屏 |
- 初始检测为纯函数 `detectTier()`（可单测）：无 WebGL2 / `saveData` / Quick View / 软件渲染器（SwiftShader、llvmpipe）/ 上次会话丢失过 context → `static`；未知触屏设备（iOS 无 `deviceMemory`）→ `low`。
- 运行时 drei `<PerformanceMonitor>` 自动降档，每 4s 最多降一次；low 仍不足 → static。
- **Context Lost**：监听 `webglcontextlost`（`preventDefault`）→ 隐藏 Canvas、显示 DOM 角色；`restored` → 重新 key 挂载 `<Experience>`；60s 内第二次丢失 → 本会话强制 static。

**相机**：原生滚动为唯一事实来源（不劫持、不用 Lenis、不用 drei `ScrollControls`）。IntersectionObserver 决定当前镜位，相机在预计算的 CatmullRom（centripetal）轨道 LUT 上 damped 移动到该镜位——是"定镜 + 样条过渡"，不是 60 单位的连续滚动长廊。深链冷启动直接放置相机，无飞行。

**可把玩的触感交互（回应你的 High-Density Tactile Interaction）**
- 展台底座可**拖拽旋转**（±35° 方位角，松手弹簧回正）；可 360° 检视的"展品"仅限道具本身，不包括截图屏幕。
- Raycast 悬停：流程节点被指到时轻微抬升 + tick 音效 + DOM 中对应节点同步高亮。
- 隐藏彩蛋：连点角色 → `surprised`；键盘输入 `debug`（或 Konami Code）→ 打开"Engine Panel"：显示 FPS / draw calls / DPR / tier，并把展台道具切换为 `wireframe:true`——让面试官看到引擎内部，呼应 HALF-RENDERED。
- 实时参数调节：Engine Panel 中提供 Quality（auto/high/low）、Motion、Seam 宽度三项（不做花哨的 GUI 面板）。

---

## 7. 逐项目专属展台 + 工程优缺点

**统一规则**：所有展台 = Stage Kit（底座 + 正确比例的干净截图屏 + 来自 `architectureFlow` 的 5 节点轨道）+ **1 个专属 Guard Moment 道具**（纯几何 primitive，不需要 Blender / GLTF）。Tier 1 的 4 个项目在 MVP 中做专属道具，Tier 2 的 5 个在 Phase 4。

**Trade-offs & Limitations 的写法**：每个案例页分两栏——"**Stated**（config 原文）"与"**Engineering Notes**（资深工程师视角的边界与技术债）"。后者由 Subagent 2 推理起草，**不是事实陈述**，必须由你逐条确认后才上线（见 §12 D4），避免把"未提及 CSRF"误写成"没有 CSRF"。

| # | 项目 | 展台：Guard Moment | Engineering Strengths（来自 config） | Trade-offs：Stated / 待确认的 Engineering Notes |
|---|---|---|---|---|
| 1 | **MYLawatan**（Tier 1） | **The Gate**：签名 QR 通行证沿轨道驶向 `Supabase RLS Lock` 节点；一张完全相同的"重放"通行证被琥珀闪光弹开。屏幕：vendor-scanner。 | 档口级 invite-token RBAC、PostgreSQL 行锁 + Stripe webhook 幂等、多档口 30 天分析、Playwright/Vitest 角色隔离测试；4 人 FYP 团队负责人 | Stated：服务端 RLS 校验优先于乐观缓存，换取零重复核销（~40ms 需确认来源）。Notes：高峰期热行锁竞争、户外场地无离线模式、token 失效/撤销未描述、webhook 乱序到达。 |
| 2 | **HRIPCB Vision Lab**（Tier 1） | **The Bench**：原始 PCB 板（**修正为真实 2759:2154 比例**，旧 HUD 被拉伸），激光扫描揭示 5 个真实 YOLO 框（坐标需重新核对）；检测器封在玻璃柜里，标签 *frozen weights*。不伪造"滤波后"图片。 | 固定协议（imgsz 1024 / conf .25 / IoU .70 / seed 42 / 独立测试集）、Gaussian & BBHE 参数扫描、Streamlit 批量 ZIP + JSON telemetry | Stated：冻结权重而非每种滤波重训。Notes：单一 seed 无置信区间、PSNR 55.54 dB 意味着变化极小、179 次实验是**团队总数**、最佳 0.5239 来自队友模块。 |
| 3 | **mySumber**（Tier 1） | **The Vault**：手机（真实 780×1688 截图）只发出一个 `alert_id` 令牌，穿过玻璃墙进入密封的 Edge Function 保险库；Groq 密钥始终不动。 | 服务端角色校验后才调用 AI、写入前预览的 CSV 导入器、全国基线方差、角色隔离 + 安全回归测试 | Stated：参考 CSV 只读打包在设备上，所有写入走 Edge Functions。Notes：CSV 过期需发版、Groq 限流与成本、LLM 根因分析只能作参考、冷启动；缺少 Worker 角色截图。 |
| 4 | **ConstructGuard**（Tier 1） | **Three Gates**：AUTO_EXECUTE（敞开）、PENDING_APPROVAL（半开）、NEVER_AUTO（焊死）；URES 48.6（截图可见）显示在表盘上；小标签 "scenario data"。 | URES 加权 + 电网碳排系数、Duty-mode 引擎、三级审批门、FastAPI 防洪中间件 | Stated：内存状态图由 scenario JSON 注入，保证确定性。Notes：数据为模拟、重启丢状态、单进程限流不支持多 worker、0.6/0.4 权重为人工设定；"Live" 措辞需改为 "scenario-driven"；config 写明 "Co-architected"。 |
| 5 | **TrueBites**（Tier 2） | **Ghost Pins**：半透明的未审核图钉悬浮在地图上方，只有"Approved"印章落下才会落地；602 / 302 计数（截图可见）。 | yt-dlp + Whisper + Groq worker、`pending_review` 队列、PostGIS + Haversine + Directions ETA、无密钥 CI | Stated：接受审核延迟换取坐标可信。Notes：单管理员队列瓶颈、yt-dlp 随平台变化易坏且有 ToS 问题、Whisper 对 Manglish 的准确度、Haversine ≠ 道路距离。 |
| 6 | **TAR UMT AI Chatbot**（Tier 2） | **The Sieve**：截图中的真实问句穿过 difflib 纠错筛 → 三层神经元栅格（256/128/64）→ 落入 50 个意图槽之一。**不模拟实时回答。** | 93.10% 5-fold CV 胜过 SVM / NB、Dropout + Label Smoothing、推理不阻塞 UI 线程；独立完成 | Stated：为离线 CPU 场景选择 TF-IDF + MLP 而非本地 LLM。Notes：封闭世界无低置信兜底、校园信息硬编码会过时、Tkinter 分发受限。**素材偏少**（1 张截图、无视频）。 |
| 7 | **Obesity Risk Benchmark**（Tier 2） | **Honest Tower**：一座半透明"泄漏的 BMI 基线"塔溶解消失，留下四根柱：87.23 / 86.52 / 84.16 / 73.52（测试已验证）。 | 移除 Height / Weight 泄漏特征、4 模型基准、Streamlit 中序列化 encoder 与元数据 | Stated：放弃平凡的高准确率。Notes："13 modifiable habits" 与界面不符（含性别/年龄/家族史）、数据集可能大部分为 SMOTE 合成、低置信度输出需提示、需健康免责声明。 |
| 8 | **TAR UMT Library Engine**（Tier 2） | **Hash Shelf**：一排桶状书架，一条冲突链（双向链表），借书时盖上 14 天到期章；CRT 框内是真实 CLI 截图。 | 自研泛型 ADT + 拉链法、Boundary/Controller/DAO 分层、借阅与罚金引擎 | Stated：要求严格的 `hashCode`/`equals` 不变式。Notes：二进制 `.dat` 无并发与事务、最坏 O(n)、未提及负载因子/扩容；"O(1)" 改写为 "average-case O(1)"。 |
| 9 | **HomeZ Storefront**（Tier 2） | **Three Doors**：Customer / Product Manager / Super Admin 三扇门，每把钥匙只开自己的门；重置密码信封按时限燃尽；橱窗里播放真实 storefront 视频。 | 全面 PDO 预处理、PHPMailer 重置 + reCAPTCHA、三角色隔离；5 人团队中负责 User Management | Stated：原生 PHP 无 ORM，便于零配置 LAMP 部署。Notes：仅为待确认项（CSRF、`session_regenerate_id`、限流、token 哈希未在 config 中提及）；**现有截图都不是你负责的模块**。 |

---

## 8. 数据诚信策略（Honesty Policy）

> 原则：**不编造，也不在 3D 巨型字体里放大存疑的说法。**

| 等级 | 内容 | 展示方式 |
|---|---|---|
| **A — 有证据**（截图可见或测试验证） | TrueBites 602 / 302、ConstructGuard URES 48.6、Obesity 四个准确率、HRIPCB 5 个真实框（修正比例并复核后） | 可用于大号字体与 3D 展台 |
| **B — 你陈述但无出处** | F1 0.9666（标注 179 次为团队总数）、93.10%、~40ms、sub-50ms、300 threads、sub-15ms、19 tables | 仅在 DOM 正文中出现，需你确认 |
| **C — 不一致，修正前隐藏** | "16 States" / "14 States" 的标签与数字不符、"13 modifiable habits"、ConstructGuard "Live"、"~99%" | 修正措辞或隐藏 |

**无需你输入即可修复**：技术栈地图改为从每个项目的 `primaryStack` 推导（消除 `CAPABILITY_STRATA` 中 8 处与项目记录不符的关联）；不渲染 `ambientGlow`。
**修改原则**：任何 config 措辞改动只在你确认后进行，并保持 config 源码格式（现有测试会解析源文本）。

---

## 9. 音效与双语

**Procedural Web Audio**（`src/audio/synth.ts`，首次点击开关时才懒加载）
- **默认静音**：在用户点击开关之前，不创建任何 `AudioContext`（避免 Chrome autoplay 警告与 iOS 锁定）。在点击处理函数中同步创建 + `resume()` + 1 sample 静音 buffer 解锁 iOS。
- 信号链：voices → master Gain（`setTargetAtTime` 无爆音）→ DynamicsCompressor（限幅）→ destination。
- 音色：`tick`（悬停，triangle 2.4 kHz、25ms、随机 ±30 cents，每 60ms 最多 1 次）、`thump`（点击，120→55 Hz 下滑 + 低通噪声）、`swell`（**仅打开项目时**，双 saw + 低通扫频 1.1s）、`chime`（celebrate，五度双正弦）。
- 开关在 TopBar 显眼位置，`aria-pressed` + 文字标签（"Sound off／声音 关"）+ 快捷键 `M`；开启 → 角色切到 `headphones`。偏好存 localStorage，但新访问仍需一次用户手势才发声。尊重 iOS 静音键。

**EN / 简体中文 i18n**（零依赖）
- `src/i18n/en.ts`（`as const`）+ `zh.ts`（类型为 `Dict<typeof en>`）→ **缺失或多余的 key 是编译错误**。
- 项目数据：`src/data/portfolio.zh.ts` **只包含文案字段**（shortLine、role、caseStudy 各段、architecture 节点标题与说明、slide caption 等）；数字、指标、技术栈、URL、媒体路径**只存在于英文 config**，读取时合并 → 事实单一来源。
- 初始值：`?lang=zh` → localStorage → `en`（不根据浏览器语言自动切换）。切换实时生效、无刷新，同步 `html[lang="zh-Hans"]`、`document.title`、meta description，并触发相机锚点重算（中文文本会改变区块高度）。
- 文风：自然克制的工程师中文，技术术语保留英文（RBAC、RLS、Edge Function…），**中文稿需你过目**。单元测试做"数字一致性"检查：中文文案中出现的每个数字必须在对应英文字段中存在。

---

## 10. 性能预算、⌘K 与可访问性

| 指标 | 预算 | 测量方式 |
|---|---|---|
| 首屏 JS（gz） | **≤170 KB**（现 257 KB） | `scripts/check-budget.mjs` 读取 `dist/.vite/manifest.json`，超标则门禁失败 |
| 懒加载 3D chunk（gz） | ≤300 KB（Spike go/no-go 线） | 同上 |
| 首屏 avatar 下载 | idle ≤100 KB；前 3 个姿势 ≤400 KB | e2e 网络日志 |
| GPU 常驻纹理 | 桌面 ≤48 MB、移动 ≤24 MB | `renderer.info.memory` → `window.__perf`（`?debug`） |
| Draw calls | high ≤60 / medium ≤40 / low ≤25 | `renderer.info.render.calls`（确定性，可在 headless 中断言） |
| LCP | 桌面 ≤2.0s、移动 ≤2.5s | Playwright `PerformanceObserver` + CPU 4× 降速；Lighthouse 手动复核 |
| CLS / INP | <0.05 / <200ms | e2e 中 web-vitals observer |
| WebGL context | 恰好 1 个，0 条 "Context Lost" 日志 | e2e console 扫描 |
| 帧时间 | p95 ≤16.7ms（桌面 high/medium） | **仅在真机测量**（你的 MacBook Air M4 + 一台真 iPhone），CI 中不断言 |

**⌘K Command Palette**（复用现有键盘逻辑与过滤器）：跳转任意项目（中英文搜索）、跳转区块、**Quick View**（卸载 3D，显示密集的项目 / 技术栈 / 联系方式列表，`?view=quick` 可直达，偏好持久化）、语言、声音、Reduced Motion、Quality、Copy email（打开后 ≤3 次按键可达）、Engine Panel。

**A11y / SEO**：Skip link、语义化 HTML、Canvas 内不出现 DOM 中没有的文字、键盘 Tab 顺序与 DOM 一致、焦点可见（琥珀色焦点环）、保留现有 OG / Twitter 标签、`og-cover.png` 在 Phase 4 用新视觉重新截取。

**部署兼容**：`vercel.json` 的 rewrite 排除规则与缓存头加入 `avatar/`（`Cache-Control: public, max-age=604800`）；`vite.config.ts` 仅调整 manualChunks（three 不进入首屏 chunk）并开启 `build.manifest`；保留 `@vercel/analytics`（含 localhost 判断）。`public/_redirects` 是 Netlify 文件、对 Vercel 无效，保留不动。

---

## 11. 依赖清单与分阶段路线

**新增（全部 `-E` 精确锁版本，发布均超过 2 周，peer 已用 `npm view` 验证）**
```
three@0.187.0  @react-three/fiber@9.8.2  @react-three/drei@10.7.9
maath@0.10.8   zustand@5.1.0
dev: @types/three@0.187.0  @playwright/test@1.65.1
react / react-dom 从 ^19.3.1 锁为 19.3.1（R3F 9.8.2 的 peer 为 react >=19 <19.4）
```
- drei 只引入 `PerformanceMonitor`、`Preload`、（dev）`StatsGl`；不用 `useDetectGPU`（运行时请求 CDN）。
- **移除**：`gsap`、`@gsap/react`、`lenis`、`lottie-web`（约 −90 KB gz）。**保留**：`framer-motion`（仅 DOM UI）、`lucide-react`、`@vercel/analytics`。
- **暂不引入**：`postprocessing` / `@react-three/postprocessing`（见 D2）、i18n 库、`r3f-perf`、`detect-gpu`、KTX2。

**路线（每个 Phase 结束都必须通过 §13 全部门禁，可随时停下并保持可发布）**

| Phase | 交付 | 退出条件 |
|---|---|---|
| **0. Spike**（约半天） | 单页：Canvas + AvatarMaterial（溶解 + Seam）+ LRU 纹理缓存，跑 `tsc` + `vite build` | Go / No-go：3D chunk ≤300 KB gz、console 干净、TS 7 与 R3F JSX 类型正常、iPhone 显存可接受。No-go 则 Phase 1 仍可独立上线。 |
| **1. DOM Shell** | 新信息架构与排版、色彩 token、诚信修正（A/B/C）、技术栈推导、EN/ZH i18n、⌘K + Quick View、声音开关 + 合成器、`<img>` 版 Pose FSM（CSS 交叉淡入）、移除 gsap/lenis/lottie、改写测试、`vercel.json` 更新 | **零 WebGL 的完整作品集**；首屏 JS ≤170 KB |
| **2. The Seam** | 常驻 Canvas、展柜、AvatarMaterial、Tier 检测 + PerformanceMonitor、Context-loss 守卫、启动 Seam、悬停 Seam、定镜相机（Lobby / Work / Contact）、Engine Panel 彩蛋 | Context-loss e2e 通过；无 composer、无粒子 |
| **3. Stages（MVP 终点）** | 9 个项目的 Stage Kit + 流程轨道、4 个 Tier 1 专属 Guard Moment、路由相机移动、±1 挂载 / 销毁、底座拖拽旋转、Raycast 节点反馈 | Tier 2 项目先只有 Kit |
| **4. Stretch** | 5 个 Tier 2 专属道具、ShardBurst 粒子彩蛋、`react-dom/server` 预渲染、OG 重截、（若 D2 选择）high 档 composer、WebP / 640px 姿势变体（需 D6 同意） | 任意子集可放弃 |
| **不做** | 全局 Bloom、深度图视差、可驾驶世界、螺旋 / 环绕卡片、网格地板、粒子光晕、滚动劫持、"进入前选择声音"门槛 | — |

---

## 12. 需要你拍板的决定（编码前）

| # | 决定 | 选项 | 我的建议 |
|---|---|---|---|
| **D1** | 强调色 | A. Solder Amber `#FF8A3D` ／ B. 保持 Cyan | **A**：与 navy 互补、对比度 7.64:1、避开"AI 全息"陈词滥调；cyan 留给角色图本身 |
| **D2** | 后期处理（Bloom / CA / Glitch） | A. MVP 全部在材质内实现，composer 作为 Phase 4 high 档可选 ／ B. MVP 就上完整 EffectComposer | **A**：角色图已烘焙发光，全局 Bloom 会糊；省 40–60 KB 与 iOS 显存；视觉目标不变 |
| **D3** | 指标诚信 | 是否同意 §8 的 A/B/C 策略？并请确认：① 实习窗口是 **Jun–Oct** 还是 config 中的 **Jun–Nov 2027**；② 是否把 **QA Automation** 加入目标岗位（现有测试**禁止**出现）；③ "16 / 14 States" 的真实含义；④ HRIPCB 179 次实验标为团队总数；⑤ ~40ms / sub-50ms / 300 threads / sub-15ms / 19 tables 是否有出处；⑥ ConstructGuard 改为 "scenario-driven" | 同意 A/B/C；③–⑥ 你给出答案后我再改 config |
| **D4** | 项目缺点（Engineering Notes） | A. 我起草、你逐条确认后上线 ／ B. 只展示 config 原文的 Stated trade-off | **A**：这是展示资深视角的关键，但必须由你确认真实性 |
| **D5** | 内容事实 | ① MYLawatan 与 TrueBites 是否确为两个独立项目？② "Advancing to National Grand Finals" 当前状态？③ 是否恢复 CV 下载（测试目前强制移除）？ | — |
| **D6** | 工具同意 | 是否允许加入 `sharp`（devDependency）生成 WebP 与 640px 姿势变体（移动端省约 40% 体积与显存）？ | 可选；不加也能交付 |

另外：本分支上的 commit 何时进行由你授权（我不会 push，按你的规则交给你执行）。

---

## 13. 测试与交付门禁（All-Pass Gate）

每个 Phase 结束和最终交付都必须全部 PASS；任何一项失败都当场定位、修复并**重跑全套**。

1. **Git 合规**：当前分支为 `feat/threejs-redesign`；`git log main` 仍为 `01c9fd9`、零推送。
2. **静态 / 单元 / 构建**：`npm run typecheck` → `npm test` → `npm run build` → `node scripts/check-budget.mjs`。
   - 单元测试：`portfolio-config`（改写，可直接 import config）、`avatar-fsm`、`i18n`（key 双向一致 + 数字一致性）、`quality-tier`、`route-station`、`import-boundary`（three 只能出现在 `src/three/`）。
3. **Playwright E2E**（`@playwright/test`，对 `vite preview` 运行，**不对 dev**——React StrictMode 双挂载会制造假的 Context Lost）：
   - 项目：`desktop`（Chromium 1440×900，`--use-angle=swiftshader --enable-unsafe-swiftshader`，`?forceWebgl=1`）、`mobile`（390×844，touch）、`no-webgl`（`--disable-3d-apis`，断言静态回退）。可选 `webkit-iphone` 需下载 WebKit（需你同意）。
   - 遍历全部路由与 9 个 `/work/:slug`：`<h1>` 可见、title 正确、**console 零 error / 零未捕获异常 / 零 "Context Lost"**、同源请求零 ≥400、外链 `href` 有效格式。
   - 无横向溢出：每个路由两种宽度下 `scrollWidth ≤ innerWidth`。
   - i18n：切换 → `html[lang="zh-Hans"]`、已知文本改变、刷新后保持、切回。
   - 音频：`addInitScript` 计数 `AudioContext` 构造次数——加载、滚动、悬停后为 **0**；点击开关后为 1 且 `running`，角色 `data-avatar-state="headphones"`。
   - FSM：滚到 #work → `presenting`；`page.clock` 快进 26s → `coffee`；连点 4 次 → `surprised`；复制邮箱 → `celebrate`；Seam 悬停 → `uReveal` 状态属性变化。
   - ⌘K：`ControlOrMeta+K` → 对话框；输入 "lawatan" 回车 → `/work/mylawatan` 且 `<h1>` 获得焦点；Quick View 卸载 Canvas。
   - 项目优缺点区块在 9 个项目页均渲染。
   - Context Loss：`WEBGL_lose_context.loseContext()` → `data-webgl="lost"`、DOM 角色可见、页面非白屏 → `restoreContext()` → `ready`（此 spec 内允许该日志）。
   - 性能计数：`?debug` 下 draw calls 与纹理数不超预算。
4. **多视口视觉自检**：1440×900 与 390×844 每个路由截图（Canvas 不做像素基线，作为人工检查产物），**由我实际打开截图检查**：无黑屏/白屏、3D 正常渲染、文字清晰、无重叠与溢出。
5. **限制如实说明**：headless SwiftShader 是 CPU 渲染，不能证明 60fps，也无法复现 iOS Safari 显存与地址栏行为 → 最终报告会明确写出哪些需要你在真实 iPhone 上确认。
6. **验收报告**：逐项列出真实执行结果、分支名、选用的角色素材、核心 3D 交互、本地预览命令（`npm run build && npm run preview`）。

---

## 附录：Subagent 之间的分歧与裁决

| 分歧 | 各方立场 | 裁决 |
|---|---|---|
| 滚动方案 | Agent 1：保留 Lenis ／ Agent 3：原生滚动 | **原生滚动**：maath 已做相机阻尼，Lenis 会双重平滑；原生滚动对 iOS 与 a11y 更稳 |
| 项目展台数量 | Agent 2：9 个独立世界 ／ Agent 3：6 个 formFactor 组件 | **Stage Kit + 每项目 1 个 Guard Moment**：5 节点轨道让每个项目天然不同，工作量可控 |
| 角色抠图 | Agent 1：离线 alpha + 深度图 ／ Agent 3：背景匹配平面 | **背景匹配 + "展柜"叙事**：零风险、无需新工具；深度图会扭曲烘焙的立方体 |
| X 光透视 | Agent 1/3：光标圆形透镜 ／ Agent 4：竖缝 | **The Seam**：线框只有右半身，透镜在左侧无效 |
| 后期处理 | Agent 3：完整 composer ／ Agent 4：完全不要 | **材质内实现为默认**，composer 留作 Phase 4 选项（D2 由你决定，因为你原始需求明确提到） |
| 粒子解体 | Agent 1：#5 签名动作 ／ Agent 4：枪毙 | **缩小为 Phase 4 的 ShardBurst 彩蛋**（仅 high 档）：保留你要求的效果，但不让它拖累 MVP |
| 性能 HUD | Agent 1：常驻 ／ Agent 4：默认显示 fps 会暴露弱点 | **隐藏彩蛋 Engine Panel**（`debug` / Konami / ⌘K 打开） |
| coding 姿势 | Agent 3 使用 ／ Agent 2、4 弃用 | **弃用**：全息屏上可读的乱码伪代码 |


---

## 实施记录：与计划不同的地方（2026-11-30）

| 计划 | 实际 | 原因 |
|---|---|---|
| drei `PerformanceMonitor` / `View` | 自写 slot 渲染器（scissor viewport）+ 自写帧率降档；**移除 drei** | 一次只有一个 3D slot；drei View 每帧 setState 且需要 tunnel，自写约 40 行更简单；依赖更少 |
| 保留 framer-motion 做 DOM 动效 | **移除 framer-motion**（新 UI 用 CSS 过渡即可） | 首屏 JS 从 257 KB 降到 ~108 KB gzip |
| Context lost → 重新挂载 `<Experience>` | **原地恢复**：three.js 在 restored 后自动重建资源，下一帧标记 ready；第二次丢失 → 本会话 static | 重新挂载会让旧 canvas 的异步 forced-loss 被误计为第二次丢失（e2e 发现） |
| idle 红通道 ≈4 单位归一化 | 未实现 | 4/255 的差在线性空间暗部只有约 0.002，肉眼不可见，不值得一个 uniform |
| Tier 2 专属道具放 Phase 4 | **9 个项目的 Guard Moment 全部完成**（全部用 primitive） | 时间允许；仍是纯几何，无新素材 |
| 启动顺序：welcome 招手 → Seam | **先 Seam 渲染 idle，再招手** | 线框图只与 idle 像素对齐，在 welcome 上扫描会错位 |
| `ShardBurst` 粒子彩蛋（Phase 4） | 未实现 | 保持 Stretch，未做 |
| `react-dom/server` 预渲染、OG 封面重截 | 未实现 | Stretch；`og-cover.png` 仍是旧版视觉，需要在上线前用 `npm run record:demos -- --og-url ...` 重截 |

**仍需你确认的事项（未改动 config 原文）**：实习窗口（config 仍为 Jun–Nov 2027）、是否加入 QA Automation、"16 / 14 States" 含义、各 Tier B 数字出处、MYLawatan 与 TrueBites 是否独立、Grand Finals 状态、全部 Engineering Notes 与中文文案的真实性审阅。

---

## v2 方向调整（2026-11-30，用户反馈"太普通"后）

| 项 | v1 | v2 |
|---|---|---|
| 3D 位置 | 右侧展柜卡片（DOM 为主） | **全屏世界**：Canvas 铺满视口，滚动驱动镜头沿一条 CatmullRom 样条连续运镜（Hero → 9 个全屏项目场景 → 技术栈陪读 → 联系） |
| 角色 | 带 navy 背景的方形贴图 + 边缘羽化 | **离线抠图**（`scripts/make-cutouts.py`，纯 NumPy/SciPy，无模型下载）+ 每个姿势一张深度图 → 2.5D 顶点位移：转向光标、弹簧摇头（bobblehead）、点击挤压回弹、拖动旋转 |
| 配色 | 单一 navy + 琥珀 | **三面世界**：玩具面骨白 `#ECE8E0` + 信号橙 `#FF4F1F`；引擎面钴蓝 `#2233F0` + 酸性绿 `#D9FF3E`；联系页信号橙满版。**Seam 打开超过中线 → 整个世界翻转到引擎面** |
| 字体 | Mona Sans 常规用法 | 巨型三行错位名字在公仔**身后**（前后景层次），每个字母随光标距离改变 wght/wdth（可变字体雕刻）+ 开场从发丝细渲染到粗体；Instrument Serif 斜体作第二声音 |
| 装饰 | 图片里烘焙的发光立方体 | 抠图时去掉，改为真实 3D 线框立方体（随主题变色、被光标排斥） |
| 转场 | 无 | 路由切换时墨色幕布 + 强调色缝线横扫 |

导航速度保留：右侧场景索引条、⌘K、速览模式、`/projects` 表格。
