---
name: 格物 · LOREDOKU 工坊
description: 书案上的推理数独编辑工坊——宣纸、墨、石青与绛，为长时间编图、写题与读题而设计的克制纸感界面。
colors:
  # 纸与墨
  xuan-paper: "#F8F6F2"
  rice-white: "#FBFAF8"
  card-paper: "#FEFDFB"
  ink: "#231E1A"
  muted-ink: "#675E56"
  secondary-ink: "#2C2621"
  hairline: "#E2DDD5"
  input-line: "#DED8CF"
  well: "#E4DDD0"
  muted-paper: "#EFECE6"
  secondary-paper: "#E9E5DD"
  secondary-paper-hover: "#DBD4C7"
  toolbar: "#E7E2DA"
  toolbar-hover: "#D9D1C4"
  toolbar-ink: "#29231F"
  # 石青
  indigo: "#326385"
  indigo-deep: "#294F6B"
  indigo-wash: "hsl(205 45% 36% / 0.1)"
  focus-ring: "#3F7BA6"
  # 绛与状态
  cinnabar: "#B93631"
  cinnabar-deep: "#9D2E2A"
  bamboo: "#2F6A4E"
  ochre: "#8C4E17"
  seal-red: "#5C2223"
  # 夜墨
  night-paper: "#1A1714"
  night-card: "#221E1B"
  moon-ink: "#EFECE7"
  moon-muted-ink: "#ACA49A"
  moon-indigo: "#75A9C7"
typography:
  display:
    fontFamily: "'霞鹜文楷', 'Kaiti SC', 'STKaiti', 'KaiTi', ui-serif, serif"
    fontSize: "24px"
    fontWeight: 400
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  section:
    fontFamily: "ui-sans-serif, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "0em"
  title:
    fontFamily: "ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  body:
    fontFamily: "ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  control:
    fontFamily: "ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1.25
    letterSpacing: "0em"
  label:
    fontFamily: "ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.33
    letterSpacing: "0em"
  micro:
    fontFamily: "ui-sans-serif, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 500
    lineHeight: 1.45
    letterSpacing: "0em"
  brand:
    fontFamily: "'Courier Prime Sans', ui-monospace, 'Courier New', monospace"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0em"
rounded:
  sm: "2px"
  md: "4px"
  lg: "6px"
  full: "9999px"
spacing:
  inline: "4px"
  tight: "8px"
  control: "12px"
  block: "16px"
  page: "24px"
  gutter: "32px"
components:
  button-primary:
    backgroundColor: "{colors.indigo}"
    textColor: "{colors.rice-white}"
    typography: "{typography.control}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.indigo-deep}"
    textColor: "{colors.rice-white}"
    typography: "{typography.control}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "40px"
  button-secondary:
    backgroundColor: "{colors.secondary-paper}"
    textColor: "{colors.secondary-ink}"
    typography: "{typography.control}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "40px"
  button-secondary-hover:
    backgroundColor: "{colors.secondary-paper-hover}"
    textColor: "{colors.secondary-ink}"
    typography: "{typography.control}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "40px"
  button-outline:
    backgroundColor: "{colors.xuan-paper}"
    textColor: "{colors.ink}"
    typography: "{typography.control}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "40px"
  button-outline-hover:
    backgroundColor: "{colors.well}"
    textColor: "{colors.ink}"
    typography: "{typography.control}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "40px"
  button-destructive:
    backgroundColor: "{colors.cinnabar}"
    textColor: "{colors.rice-white}"
    typography: "{typography.control}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "40px"
  button-destructive-hover:
    backgroundColor: "{colors.cinnabar-deep}"
    textColor: "{colors.rice-white}"
    typography: "{typography.control}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "40px"
  input:
    backgroundColor: "{colors.xuan-paper}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
    height: "40px"
  card:
    backgroundColor: "{colors.card-paper}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "24px"
  nav-item:
    backgroundColor: "{colors.xuan-paper}"
    textColor: "{colors.muted-ink}"
    typography: "{typography.control}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
    height: "36px"
  nav-item-active:
    backgroundColor: "{colors.indigo-wash}"
    textColor: "{colors.indigo}"
    typography: "{typography.control}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
    height: "36px"
  chip:
    backgroundColor: "{colors.secondary-paper}"
    textColor: "{colors.secondary-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "2px 8px"
  segmented-option:
    backgroundColor: "{colors.xuan-paper}"
    textColor: "{colors.muted-ink}"
    typography: "{typography.control}"
    rounded: "{rounded.md}"
    padding: "6px 12px"
    height: "32px"
  segmented-option-selected:
    backgroundColor: "{colors.secondary-paper}"
    textColor: "{colors.secondary-ink}"
    typography: "{typography.control}"
    rounded: "{rounded.md}"
    padding: "6px 12px"
    height: "32px"
---

# Design System: 格物 · LOREDOKU

## Overview

**Creative North Star: "书案工坊 / The Scholar's Desk"**

「格物」出自「致知在格物」：把事物拆开看清。界面因此不是仪表盘，而是一张摊在桌上的书案——宣纸做底，墨写字，石青是唯一允许出声的颜色，绛只用来提醒危险。地图、资源、谜题都以「纸上的东西」出现：卡纸比宣纸亮一档，像叠在上面；阴影是暖褐色，因为纸不投冷光。

这套系统目前只有一个使用者：作者本人，长时间坐在桌前编地图、摆锚点、写线索。最高目标不是「打开时惊艳」，而是**一小时后还认得清**。层级靠留白与字重；选中、脏、保存中必须一眼可辨；动效只服务状态，不做页面入场。

夜里换成「夜墨」：深棕底、月白字、提亮的月青。夜墨不是纯黑，也不是霓虹。玩家侧页面（列表、游戏）另有自己的排布，不在本篇范围。

**Key Characteristics:**
- 宣纸底、卡纸面、墨字；中性色全部落在 28–40 的暖色相上
- 石青（#326385）只给主操作、选中、焦点；绛只给不可逆动作
- 矩形圆角不超过 6px；描边 1px；常驻面板不浮，阴影只给临时浮起的东西
- 六档字号，正文唯一 14px；霞鹜文楷只做点睛
- 动效四档时长（120 / 180 / 260 / 360ms），页面没有入场

## Colors

**墨 · 宣 · 靛 · 绛。** 四个字管住整套颜色：宣纸做底，墨做字，石青做唯一的界面彩色，绛只做危险。

### Primary

- **石青 (Stone Indigo)（#326385）**：主操作按钮、当前导航项、选中状态的连续 3px 边、链接。它一屏出现超过两处，层级就已经没说清。
- **深石青 (Deep Stone Indigo)（#294F6B）**：石青的悬停与按下色；往沉里走一档，不往亮里走。
- **焦点青 (Focus Indigo)（#3F7BA6）**：2px 焦点环。只描边，不填色。
- **石青淡 (Indigo Wash)（hsl(205 45% 36% / 0.1)）**：当前导航项的底，像墨在纸上被水化开的一层。

### Secondary

- **暖纸灰 (Warm Paper Grey)（#E9E5DD）**：次级按钮、分段控件选中底、徽标底。不是第二种颜色，只是「比纸再深一点的纸」。
- **暖纸灰压深 (Pressed Warm Paper)（#DBD4C7）**：次级按钮悬停。
- **凹面 (Sunken Paper)（#E4DDD0）**：ghost / outline 按钮与列表行的悬停底；比纸面深、比工具栏浅。

### Tertiary

- **绛 (Cinnabar)（#B93631）**：删除、清空、覆盖这类不可逆动作。只表达危险，不做装饰。
- **深绛 (Deep Cinnabar)（#9D2E2A）**：绛的悬停。
- **竹青 (Bamboo Green)（#2F6A4E）** 与 **赭石 (Ochre)（#8C4E17）**：成功与警告两种状态；徽标底取它们 12% 的淡色。
- **印朱 (Seal Red)（#5C2223）**：字标 LOREDOKU 里 R-E-D 三个字母的颜色，全站仅此一处。

### Neutral

- **宣纸 (Xuan Paper)（#F8F6F2）**：页面底。
- **本色白 (Rice White)（#FBFAF8）**：主色按钮与状态徽标上的字，比纯白软。
- **卡纸 (Card Paper)（#FEFDFB）**：卡片与弹层底，比宣纸亮一档——纸叠纸，靠亮度分前后，不靠阴影。
- **墨 (Ink)（#231E1A）**：正文与标题。
- **重墨 (Heavy Ink)（#2C2621）**：次级按钮与选中分段上的字，比墨再沉一点。
- **淡墨 (Light Ink)（#675E56）**：说明、副标题、占位符、未选中导航。浅色下 4.67:1。
- **界线 (Hairline)（#E2DDD5）** 与 **输入框界线 (Input Hairline)（#DED8CF）**：1px 分隔与输入框描边。
- **沉纸 (Muted Paper)（#EFECE6）**：表头、禁用底。
- **工具栏纸 (Toolbar Paper)（#E7E2DA）**、**工具栏纸压深 (Toolbar Pressed)（#D9D1C4）**、**工具栏墨 (Toolbar Ink)（#29231F）**：编辑器图标按钮的常态、悬停与字色；工具栏属于 chrome，比内容面更沉。

### Night（夜墨）

深色主题把上面每个角色换一次值：**夜墨 (Night Ink)（#1A1714）**、**夜纸 (Night Card)（#221E1B）**、**月白 (Moon White)（#EFECE7）**、**月灰 (Moon Grey)（#ACA49A）**、**月青 (Moon Indigo)（#75A9C7）**。夜墨是深棕而不是纯黑；月灰与淡墨同一对比度档，因为夜里更需要看得清。

### Named Rules

**The Ink-and-Paper Rule.** 底色与字色永远成对取自纸墨两族；组件里不写白、黑、灰度定色，否则深色主题立刻留白疤。

**The One Indigo Rule.** 石青只给主操作、选中、焦点三类东西。它稀有，才有分量。

**The Night-Is-Not-Black Rule.** 深色底是暖棕，字是月白；不用纯黑底，也不用霓虹描边。

## Typography

**Display Font:** 霞鹜文楷（'霞鹜文楷', 'Kaiti SC', 'STKaiti', 'KaiTi', ui-serif, serif）
**Body Font:** 系统 sans（ui-sans-serif, system-ui；Windows 微软雅黑 / macOS 苹方）
**Label/Mono Font:** Courier Prime Sans（品牌字标）；界面本身不用等宽正文。

**Character:** 一支楷体只负责第一眼，其余全部是系统 sans。楷体是这套界面里唯一的手，所以它必须稀有——出现得越少，越像题字而不是皮肤。

### Hierarchy

- **Display** (400, 24px/1.25, -0.025em): 页面标题、404、空状态标题、主题名。字标之外的楷体只在这里。
- **Section** (600, 18px): 面板内的分组标题。
- **Title** (600, 16px/1.25): 卡片标题、表单分节。
- **Body** (400, 14px/1.5): 唯一的正文；说明、表格、表单值、描述都用它。
- **Control** (500, 14px): 按钮、导航项、输入值。
- **Label** (500, 12px): 表单标签、徽标、tooltip。
- **Micro** (500, 11px): 计数、「格」这类附注；中文到 11px 为止，再小会糊。
- **Brand** (400): LOREDOKU 字标，逐字母排；字号由页头高度推算，不写死。

### Named Rules

**The One Kaiti Rule.** 霞鹜文楷只出现在 24px 标题、空状态与结算结束语；正文、表格、表单标签一律系统 sans。把楷体铺满中文界面，就是廉价国风。

**The Six-Step Rule.** 字号只有 11 / 12 / 14 / 16 / 18 / 24 六档；想要第七档，先用间距或字重解决。

**The Red Three Letters Rule.** 字标只把第 3–5 个字母（R-E-D）染成印朱，其余保持墨色。

## Layout

页头 56px 粘顶、1px 界线、宣纸 95% 加 8px 背景模糊；内容栏上限 1280px（max-w-7xl），左右 24px。页面根容器纵向节奏 24px，块与块 16px，控件与控件 12px。

工坊是桌面工具：根容器最小 1024px，更窄时整页横向滚动。这不是「还没适配」，是决定不适配——编辑器左面板 280、右信息抽屉 320、底部动作条 13 个动作，再压任何一栏都摊不开。玩家侧页面另有竖屏排布，不在本篇。

编辑器两栏：340px 工具/资源列 + 自适应画布，间距 24px；左面板可收起到 40px，右抽屉固定 320px，面板头统一 40px。列表行高 64px：缩略图 64×40、名称 192px、时间 208px、操作 160px，中间一列吃掉剩余宽度。卡片网格最多 4 列（sm 2 / lg 3 / xl 4）。

### Named Rules

**The 24/16/12 Rule.** 页面 24、块 16、控件 12。没有第四档间距；再密就换布局，不压间距。

**The 1024 Rule.** 工坊不折叠成抽屉，1024px 以下横向滚动；画布是主角，不能被压死。

**The No-Canvas-Chrome Rule.** 画布上除了标尺、格子与必要的操作浮层，不加装饰性覆盖物。

## Elevation & Depth

一套「纸叠纸」的深度。常驻面板是平的：只有 1px 界线与一档底色差（宣纸底 / 卡纸面 / 凹面）。阴影只给临时浮在画布或内容之上的东西——弹窗、tooltip、拖拽预览、抬起的名册卡。阴影是暖褐（28 30% 20%）而不是黑，因为纸不会投出冷光；每一档两层：一层 1px 贴地，一层大模糊定高度。

### Shadow Vocabulary

- **纸面 (paper)** (`0 1px 1px hsl(28 30% 20% / 0.04), 0 2px 6px hsl(28 30% 20% / 0.045)`): 卡片在页面上的常态，几乎看不见，只把卡纸和宣纸分开。
- **浮起 (lifted)** (`0 2px 4px hsl(28 30% 20% / 0.05), 0 10px 28px hsl(28 30% 20% / 0.1)`): 弹窗与所有浮层。
- **悬停 (hover)** (`0 2px 4px hsl(28 30% 20% / 0.06), 0 8px 18px -8px hsl(28 30% 20% / 0.18)`): 名册卡抬起 2px 时的影，用来补上离地的那 2px。

### Named Rules

**The Flat Panel Rule.** 常驻面板不浮：默认没有阴影，悬停也不抬升。层级靠底色与 1px 界线。

**The Temporary Float Rule.** 阴影只在「临时浮起」时出现；元素落回版式后，阴影必须消失。

**The Colored Shadow Rule.** 阴影用暖褐，不用黑；深色主题把暖褐压到 3% 明度，而不是直接换纯黑。

## Shapes

6px 是上限。卡片与弹窗 6px，按钮、输入框、导航项 4px，chip 与徽标 2–4px；圆形只给头像、图标按钮与进度环。描边统一 1px。选中不用第二圈描边，而是一条连续的 3px 石青边——1px 边框加 2px 外扩，中间不留纸色。

### Named Rules

**The 6px Ceiling Rule.** 矩形圆角不超过 6px。更大的圆角会让工坊滑向 SaaS 玩具。

**The One Edge Rule.** 一个状态只画一条边：选中是 3px 连续主色边，不再叠加外环或阴影。

## Components

### Buttons

像压在纸上的印章：平、实、按下沉 1px。

- **Shape:** 4px 圆角，40px 高，水平内边距 16px；小号 36px / 12px，大号 44px / 32px。
- **Primary:** 石青底、本色白字，14px / 500。
- **Hover / Focus:** 悬停换深石青，120ms；焦点是 2px 焦点青环，贴边、不带 offset；按下向下 1px，不缩放、不加阴影。
- **Secondary / Outline / Ghost / Destructive:** 暖纸灰底；透明底 + 输入框界线；纯悬停底；绛底。危险动作永远用绛，不借用石青。

### Inputs

像在纸上挖出来的凹槽。

- **Style:** 4px 圆角，40px 高，水平内边距 12px，1px 输入框界线，宣纸底。
- **Focus:** 只加 2px 焦点青环，描边颜色不变——边色留给错误态。
- **Error / Disabled:** 错误时边色转绛；禁用 50% 透明度，不换底色。

### Cards

叠在宣纸上的一张卡纸。

- **Corner:** 6px 圆角，1px 界线，卡纸底，纸面阴影。
- **Padding:** 24px；标题 16px / 600，描述 14px 淡墨；卡内纵向间距 8px。
- **Behavior:** 卡片默认不做悬停抬升；只有名册卡例外。

### Navigation

书签：一条页头，当前页是全站唯一彩色的 chrome。

- **Style:** 56px 页头；导航项 4px 圆角、12px 水平内边距、14px / 500。
- **States:** 未选中淡墨，悬停工具栏纸 70%；选中石青淡底 + 石青字，悬停加深到石青 20%。

### Segmented Radio

纸签。

- 外层 4px 圆角 + 1px 界线，内部两段；选中暖纸灰底、重墨字；未选中宣纸底、淡墨字。最小宽 56px，高 32px。

### 名册卡（Signature）

参与者的名片，不是列表项。

- 6px 圆角、卡纸底、1px 界线；悬停抬起 2px 并换悬停阴影。
- 选中：1px 石青边加 2px 外扩，合起来是连续 3px，不再加第二圈。
- 人物色：角色 themeColor 以 16% 透明度铺满卡纸（z-index: -1 + isolate），头像本身不放大、不改色——颜色属于那个人，不属于界面。
- 已放置：整卡压到 50% 透明度，不隐藏；状态可辨但不喧宾夺主。

### Dialog

临时浮起的一张纸。

- 遮罩纯黑 60%；面板宣纸底、6px 圆角、24px 内边距、浮起阴影；居中用定位而不是 transform 动画，只动透明度（进 180ms / 出 135ms）。
- 禁止点遮罩关闭：关掉弹窗必须是一个明确动作。

## Do's and Don'ts

### Do:

- **Do** 颜色只走语义 token（`bg-background` / `text-muted-foreground` / `border-border`）；换主题只改两套变量。
- **Do** 用 24 / 16 / 12 三档间距与 1px 界线分块。
- **Do** 悬停用 `*-hover` token，不写 `/90` 这类临时透明度。
- **Do** 让石青稀有：主操作、选中、焦点之外不出现。
- **Do** 手写体只做点睛：24px 标题、空状态、结算结束语。
- **Do** 深色下重新检查对比度；月灰与淡墨都是为长时间注视调的。

### Don't:

- **Don't** 在组件里写定色（`bg-white` / `text-black` / 紫蓝渐变 / 青色发光），深色下立刻留疤。
- **Don't** 给常驻面板加阴影或悬停抬升。
- **Don't** 把楷体铺到正文、表格、表单标签上。
- **Don't** 用超过 6px 的矩形圆角；也不要靠点遮罩关闭弹窗。
- **Don't** 加页面入场动画或错峰显现；动效只服务状态。
- **Don't** 把作品内容色（地图背景、资源/角色色块、区域色、区域标签字体）换成主题 token——它们属于作者的作品，不随主题变。
