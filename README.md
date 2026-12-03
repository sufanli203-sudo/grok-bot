# Grok Bot 庭院花房看板 (`grok-bot-atelier`)

一套 **零打包、零外部 3D 模型（无 `.glb`）** 的纯静态 Three.js (`0.170` ES Module) 3D 办公看板。  
以「极简建筑庭院 / 玻璃花房工作室」为视觉载体，兼具 **日常交互工作台** 与 **副屏沉浸壁纸 (`?mode=wallpaper`)** 双形态，100% 兼容原有 Grok Bot 实时频道协议。

> 本 README 同时面向 **人类维护者** 与 **Grok Bot（自动化修改/上线代理）** 编写：所有修改入口均精确到文件与函数名。

---

## 1. 技术栈与运行特性

- **纯静态前端**：原生 HTML + CSS + ES Modules，无需 `npm install`、`vite` 或任何构建步骤。
- **3D 引擎**：Three.js `0.170.0`（在 `index.html` 的 `<script type="importmap">` 中通过 jsDelivr CDN 加载）。
- **场景资产**：全部由代码程序化生成（建筑三翼、45° 斜接剖切屋顶、玻璃花房、枯山水庭院、锦鲤池、石灯笼、串灯、枫树/橄榄树、14 种 Bot 角色外观与微纹理贴图），不依赖外部 `.glb` 文件。
- **浏览器要求**：任意现代桌面/移动端浏览器（需通过 HTTP 静态服务打开，**不要**直接双击 `file://` 打开，否则浏览器会拦截 ES Module 与 `fetch`）。

---

## 2. 目录与模块职责地图

```text
grok-bot-atelier/
├── index.html             # 入口页：importmap、HUD 骨架、频道连接弹窗
├── styles.css             # 浅/暗宣纸玻璃 UI 主题、沉浸模式样式、声音弹窗样式
├── app.js                 # 总控：URL 参数解析、数据源切换、键盘快捷键、本地演示模拟
├── feed.js                # 实时频道协议订阅（relay.0xcodila.com WebSocket + ntfy.sh SSE + 缓存）
├── README.md              # 本文档
├── audio/
│   └── sound.js           # 顶栏喇叭按钮 + WebAudio 五声音阶轻音效 + 可选背景音乐循环
├── data/
│   ├── office-plan.js     # 中文团队花名册（短名 shortName、岗位 role、默认楼层映射）
│   └── demo-state.json    # 无频道/无后端时的本地演示初始状态（3 队 9 位成员）
├── lib/
│   ├── feedbase.js        # 解析 #<topic> / #<topic>@<host> / ?feed=<host>
│   ├── state.js           # 状态归约器（将频道 JSON 行合并为统一 state 快照）
│   └── util.js            # 通用小工具
├── scene/
│   ├── palette.js         # 日系/北欧低饱和度哑光 PBR 材质与 Canvas 程序化纹理库
│   ├── estate.js          # 3D 庭院三翼建筑、家具、工位坐标、休闲点位、视角锚点
│   ├── atmosphere.js      # 四时日照引擎（晨光/午后/落日/夜灯/自动）、阴影、锦鲤/树影/萤火虫
│   ├── actors.js          # Bot 3D 角色控制器、工位与庭院漫游分配、头顶气泡标签
│   ├── scene.js           # 正交等轴测相机（弹簧缓动）、拖拽/旋转/缩放、射线拾取与渲染循环
│   ├── blobgen.js         # Grok Bot 14 种角色造型生成器
│   ├── looks.js           # 角色配色与外观辅助
│   ├── outlines.js        # 轮廓辅助
│   └── spring.js          # 临界阻尼弹簧与 clamp 工具
└── ui/
    └── ui.js              # 顶栏切换、等你处理列表、团队名册、右侧 Bot 详情卡、动态/例行日程抽屉
```

---

## 3. 数据接入协议与运行模式（按优先级）

打开页面后，`app.js` 按以下顺序决定数据源：

1. **实时频道模式（推荐上线方式，纯前端直连）**  
   当 URL 带有合法频道标识时，`feedFromLink(location)` 命中，进入 `feed.js` 的 `connectFeed()`：
   - `https://<你的域名>/#<topic>`：同时订阅 `https://relay.0xcodila.com/<topic>`（WebSocket）与 `https://ntfy.sh/<topic>`（SSE），自动去重合并，并缓存最近消息在 `localStorage`。
   - `https://<你的域名>/#<topic>@<host>` 或 `?feed=<host>#<topic>`：仅连接你指定的自建 ntfy / relay 服务（仅允许 `https://` 或 `http://localhost` / `127.0.0.1`）。
   - **隐私机制**：`#<topic>` 位于 URL fragment（哈希）内，HTTP 请求本身不会将其发给静态托管服务器。

2. **本地 / 自托管后端轮询模式**  
   若 URL 不带 `#<topic>`，页面会尝试每 `1.5s` 请求同源接口 `GET api/state?since=<version>`；只要返回 `200 OK` JSON 即切换为实时模式。

3. **本地演示模式（兜底）**  
   若无 `#<topic>` 且 `api/state` 不可用（例如纯静态托管直接访问首页），自动加载 `data/demo-state.json` 并每 `5.5s` 执行 `stepDemo()` 模拟状态流转，顶栏徽章显示 `演示`。

### 频道单行 JSON 消息协议（每条 ≤ 4 KB）

Bot 向频道发送以下任一单行 JSON 即可驱动看板：

```json
{"bot":"Nico-NBT发文","status":"working","step":"正在润色案例段落"}
{"roster":["Nico-NBT发文","Vera-GV发文","Ora-市场统筹"]}
{"groups":{"Nico-NBT发文":"发文","Ivy-市场调研":"调研","Ora-市场统筹":"运营"}}
{"looks":{"Nico-NBT发文":{"shape":"bean","color":"#6A8E7F","accessory":"none"}}}
{"chat":{"Nico-NBT发文":"grokbot://app/v1/agent?id=xxx"}}
{"type":"usage","total_used_pct":34,"resets_at":"2026-12-07T00:00:00Z","bots":{"Nico-NBT发文":4.2}}
{"routines":{"bot":"Ora-市场统筹","items":[{"name":"每周选题统筹","schedule":"每周一 09:30","next_run":"2026-12-07T09:30:00+08:00"}]}}
```

- 支持的 `status` 值：`working`（工作中）、`waiting_user`（等你处理）、`error`（出错）、`stuck`（卡住了）、`done`（已完成）、`idle`（小憩中）。
- 处于 `working` 但超过 20 分钟无新消息的 Bot 会自动降为 `idle`（见 `feed.js` 中的 `QUIET_MS`）。

---

## 4. URL 参数速查

| 参数 / 片段 | 示例 | 作用 |
| --- | --- | --- |
| `#<topic>` | `/#my-team-topic` | 连接实时频道（`topic` 需匹配 `/^[A-Za-z0-9_-]{6,64}$/`） |
| `#<topic>@<host>` | `/#my-topic@ntfy.example.com` | 指定单个自建 ntfy / relay 服务器 |
| `?mood=<key>` | `/?mood=night` | 强制日照氛围：`auto` / `morning` / `day` / `golden` / `night` |
| `?mode=wallpaper` | `/?mode=wallpaper` | 副屏壁纸模式：隐藏顶栏、侧栏、视角控件与声音模块，仅留底部轻提示 |
| `&cycle=<秒>` | `/?mode=wallpaper&cycle=20` | 壁纸模式下自动按秒数轮巡 `全景庭院 → 发文 → 调研 → 运营`（≥ 6 秒生效） |

---

## 5. 给 Grok Bot 的快速修改指南

当用户让你修改团队、外观、文案或准备上线时，直接定位以下位置：

### 5.1 修改团队结构、成员与岗位展示
- **`data/office-plan.js`**：维护 `PEOPLE`（成员全名 → `{ floor, desk, role, short }`）与 `FLOOR_ORDER`。实时频道收到同名 Bot 时，会自动显示这里配置的中文短名和岗位副标题。
- **`scene/actors.js` → `mapFloorToWingKey(floor, index)`**：决定每个 `floor`（团队名）映射到 3D 场景的哪一翼：
  - `media`（后左：木屋工坊，默认匹配 `发文 / content / media`）
  - `library`（后右：胡桃木书房，默认匹配 `调研 / research / publish / library`）
  - `ops`（前右：玻璃花房，默认匹配 `运营 / ops / coord / finance`）
  - 新增自定义团队名时，在这里补关键词即可精准入座。
- **`data/demo-state.json`** & **`app.js` → `DEMO_STEPS`**：修改无频道时的默认演示数据和模拟动态文案。

### 5.2 调整 3D 建筑、工位与休闲点
- **`scene/estate.js`**：
  - 工位数组：`mediaDesks`（4+1 预留）、`libDesks`（2+2 预留）、`opsDesks`（3+1 预留）。超过当前可见工位数的 Bot 会自动复用或略微偏移入座；若某队长期超过 4 人，把对应 `optional: true` 删掉即可立刻生成实体书桌。
  - 休闲漫游点：`lounges` 数组，每一项含 `{ pos, floorY, yaw, sit }`。**注意**：修改 `pos.y` 时务必同步填准确的 `floorY`（地面高度），确保角色脚底状态环紧贴地面/木台。
  - 区域相机焦点：`wings` 对象（`all / media / library / ops` 的 `target` 与 `zoom`）。
- **`scene/palette.js`**：统一管理所有建筑抹灰、木材、布艺、绿植与夜灯自发光材质。
- **`scene/atmosphere.js`**：统一管理 4 个时段（`MOODS`）的太阳方向、阴影强度、背景渐变与 `dark: true/false` 主题切换。

### 5.3 修改品牌标题、UI 配色与交互
- **`index.html`**：修改 `<title>`、顶栏标题 `Grok Bot 庭院`、频道弹窗提示文案。
- **`styles.css`**：顶部 `:root`（浅色暖纸主题）与 `html[data-theme="dark"]`（深墨宣纸夜灯主题）管理全站 CSS 变量。
- **`ui/ui.js`**：修改状态中文文案 `STATUS_LABEL`、顶部计数、Bot 详情卡指标、动态/例行日程抽屉。
- **调试句柄**：浏览器控制台暴露 `window.atelier`（含 `scene, camera, cam, estate, atmosphere, actors, focusWing, focusBot, setMood, zoom, resetView`），方便快速微调机位。

### 5.4 上线前外部依赖清单（按需私有化/删减）

当前项目仅有以下 4 处外部请求，**均已做好降级容错**；若目标网络环境（如国内纯内网或严格隐私策略）需要完全自托管，按需替换：

| 位置 | 外部地址 | 用途 | 替换/关闭方式 |
| --- | --- | --- | --- |
| `index.html:14-15` | `cdn.jsdelivr.net/npm/three@0.170.0/...` | Three.js 模块 | 下载 `three@0.170.0` 到 `./vendor/three/` 并改 `importmap` |
| `index.html:9` | `fonts.googleapis.com` (`Noto Sans SC`) | 字体 | 删除该 `<link>` 即可平滑回退系统无衬线字体，或改本地 woff2 |
| `audio/sound.js:9` | `https://0xcodila.com/.../music-loop.m4a` | 可选背景音乐 | 替换为自托管音频，或在 `app.js` 传 `initSound({ slot, withMusic: false })` 仅保留本地 WebAudio 音效 |
| `feed.js:209` | `https://relay.0xcodila.com/_beacon` | 原项目匿名访问计数 | 若完全私有部署，可直接将 `beacon()` 函数体置空 |

---

## 6. 本地预览与上线部署

### 本地开发预览

```bash
cd grok-bot-atelier
python -m http.server 8895 --bind 127.0.0.1
```

打开浏览器访问：
- 工作台：`http://127.0.0.1:8895/`
- 落日 / 夜灯预览：`http://127.0.0.1:8895/?mood=golden`、`http://127.0.0.1:8895/?mood=night`
- 副屏壁纸模式：`http://127.0.0.1:8895/?mode=wallpaper&cycle=20`

### 静态托管上线（任选其一）

本目录本身就是最终构建产物（Root Directory = `grok-bot-atelier/`，Build Command 留空）：

- **Cloudflare Pages / Netlify / Vercel**：直接上传或绑定仓库目录，无需构建命令，启用 HTTPS 即可。
- **GitHub Pages**：将本目录内容推送至发布分支，开启 Pages 即可通过 `https://<user>.github.io/<repo>/#<topic>` 访问。
- **Nginx 自托管**：直接将目录作为 `root` 托管，无需 SPA History Rewrite（确保 `.js` 返回 `application/javascript`、`.json` 返回 `application/json`）。若与本地后端同域部署，将 `/api/state` 反向代理至后端即可。

### 上线前必查清单（Grok Bot 执行）

1. **安全检查**：确认代码中没有硬编码真实 `topic`、私密域名、Token 或 `.env` 文件。
2. **语法检查**：在项目根目录执行所有 `.js` 的 `node --check`，并确认 `data/demo-state.json` 为合法 JSON。
3. **浏览器烟雾验证**：
   - 打开 `/?mood=day`：控制台 0 报错（静态模式下 `GET /api/state -> 404` 属正常兜底）；顶栏、三翼切换、声音弹窗、点击 Bot 详情卡均无遮挡。
   - 打开 `/?mood=night`：深色主题与石灯笼/串灯/书房/花房吊灯点亮正常。
   - 点击 `沉浸` 或打开 `/?mode=wallpaper`：侧栏/顶栏/视角栏完全隐藏，仅剩底部居中状态条。
   - 测试带 `#<test-topic>` 访问：确认顶栏徽章切为 `实时` 并正常接收状态推送。
