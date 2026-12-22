# 项目规划说明：简记（QuickNote Mobile）v2

## 1. 项目目标与定位
- **目标**：构建一款极简、纯本地离线的日常随身记事 Android 应用（`.apk`），完整走通“Web 前端开发 → 单元测试 → Capacitor 封装 → 真机调试 → Release 签名打包”的全流程。
- **定位**：打开即写、零登录、零云端依赖、低心智负担。
- **非目标（V1 严禁引入）**：不做后端服务与账号体系、不做云同步、不做富文本编辑器、不做文件夹嵌套、不做图片/语音附件。

## 2. 技术栈与运行环境
- **开发平台**：Windows PC
- **推荐版本基线**：Node.js LTS（20/22）、Vite + React + TypeScript、Tailwind CSS、Capacitor 7（需 JDK 21；若选用 Capacitor 6 则对应 JDK 17）
- **样式方案**：Tailwind CSS（移动端优先，适配 `100dvh`、Edge-to-Edge 状态栏与安全区边距）
- **测试工具**：Vitest（仅针对纯逻辑模块编写最小化核心单测）
- **本地存储**：
  - V1 底层使用 `localStorage`，但在 `services/storage.ts` 中统一抽象为 **异步（`Promise`）接口**，并增加 Schema 版本号与 `try/catch` 容错（防止脏数据或存储超限崩溃），确保后续迁移到 `@capacitor/preferences` 或 SQLite 时上层业务代码零改动。
- **原生插件（按需最小化引入）**：
  - `@capacitor/clipboard`：一键复制单条/全部笔记
  - `@capacitor/haptics`：勾选完成、置顶等操作触发轻震动反馈
  - `@capacitor/app`：接管 Android 物理/手势返回键
  - `@capacitor/status-bar`：控制状态栏图标深浅色与背景，避免顶部栏撞色
  - `@capacitor/filesystem` + `@capacitor/share`：将 JSON 备份写入临时文件并调起 Android 系统分享面板（解决 WebView 下 `<a download>` 失效问题）
  - `@capacitor/keyboard`（按需）：若真机仅靠 `adjustResize` 仍有软键盘遮挡或留白问题时介入调整

## 3. 核心数据模型与存储接口（TypeScript）
```ts
export type NoteTag = 'todo' | 'idea' | 'expense' | 'memo';

export interface NoteItem {
  id: string;           // 唯一ID（经 utils/id.ts 生成，优先 crypto.randomUUID，非安全上下文自动降级）
  content: string;      // 正文内容（纯文本，支持换行，保存前 trim，禁止纯空白）
  tag: NoteTag;         // 分类标签：待办 / 灵感 / 消费 / 备忘（向后兼容旧数据中的 shopping）
  isPinned: boolean;    // 是否置顶
  isDone: boolean;      // 是否已完成（主要用于 todo / expense）
  createdAt: number;    // 创建时间戳（ms）
  updatedAt: number;    // 更新时间戳（ms，仅正文或标签实际变化时更新）
}

export type SortMode = 'default' | 'date_desc' | 'date_asc';

export interface AppSettings {
  lastUsedTag: NoteTag;   // 记住上次新增时选择的标签
  showCompleted: boolean; // 是否显示已完成条目
  sortMode: SortMode;     // 排序模式：默认（未完成优先） / 创建日期最新 / 创建日期最早
}

export interface BackupPayload {
  schemaVersion: 1;       // 备份结构版本号，便于后续迁移与导入校验
  exportedAt: number;     // 导出时间戳（ms）
  notes: NoteItem[];
  settings: AppSettings;
}

export interface StorageService {
  loadNotes(): Promise<NoteItem[]>;
  saveNotes(notes: NoteItem[]): Promise<void>;
  loadSettings(): Promise<AppSettings>;
  saveSettings(settings: AppSettings): Promise<void>;
}
```

## 4. 页面结构与交互规范（单页主视图 + 轻量弹窗 + 全局 Toast）
1. **顶部栏（Header）**
   - 左侧：极简双段模式切换 `[ 记事 | 消费 ]`（将 `待办 / 灵感 / 备忘` 与 `消费` 清晰分为两套独立界面）
   - 右侧：日历图标（记事模式右下角显条数、消费模式右下角显消费金额）+ 搜索图标 + 设置/备份图标
2. **双视图体验**
   - **记事视图**：`全部 / 待办 / 灵感 / 备忘` 筛选（支持主内容区左右滑动切换二级分类并配柔和淡入淡出过渡）+ 三模式排序 + 舒缓记事卡片 + 单行记事输入胶囊与模板抽屉
   - **消费视图**：`全部 / 餐饮 / 日用 / 交通 / 购物 / 娱乐 / 其他` 筛选（支持左右滑动切页与顶栏自动居中跟随）+ 消费统计概览卡（默认今日，可切本周/本月/全部，附累计总额）+ 纯 SVG 圆环类型占比统计表 + 按日带当日小计的消费明细卡片 + 消费单行速记胶囊与专属编辑抽屉
   - **外观主题与视觉装饰**：支持「跟随系统 / 浅色 / 深色」三态切换并本地持久化（零闪屏初始化），底层轻量内联 SVG 统一粉彩瀑布彩虹装饰，记事与消费首张卡片右上角均配探头小猫角标（深色模式佩戴白色卡通睡帽）。
3. **记事列表区（List View）**
   - 排序规则：均保持**置顶优先**；默认模式下**未完成优先 → 更新时间倒序**，日期模式下按**创建日期最新/最早**排序并附带轻量日期分组头（`今天` / `昨天` / `M月D日`）
   - 单条卡片展示：
     - 勾选框：切换 `isDone`（完成态文字划线、降透明度，触发轻震动）。当 `showCompleted === false` 时勾选完成，自动弹出底部 Toast（`已完成 · 撤销`），避免条目突然消失引发误操作焦虑。
     - 正文内容：列表态最多展示 4 行（`line-clamp-4`）防长文本撑爆屏幕，点击卡片进入编辑弹窗查看/修改全文。
     - 底部元信息：低饱和色点标签 + 相对时间（`刚刚` / `X分钟前` / `今天 HH:mm` / `昨天 HH:mm` / `YYYY-MM-DD`）
     - 快捷操作：单卡右下角统一收拢至 1 个轻量 `···` 更多按钮，点开有序提供置顶/取消置顶、复制（`Clipboard` + Toast 提示）、删除（**点击即删 + 底部 3 秒“撤销”Toast**），避免列表拥塞
   - 空状态：无记录或搜索无结果时给出轻量引导文案
4. **底部极速输入栏（Quick Composer，固定吸底）**
   - 极简单行悬浮输入胶囊：左侧仅保留 1 个当前标签切换器（默认记住上次所选，点击轻弹 4 选 1 浮层），中间 1~4 行自适应输入框，右侧提供 1 个轻量模板速填入口（弹出当前分类专属速填抽屉，自动拼装纯文本）与发送/保存按钮（对输入执行 `.trim()` 后为空时禁用）
5. **编辑弹窗（Edit Modal）**
   - 支持编辑正文、切换标签、置顶与完成态
   - 仅当内容或标签实际发生变更时才刷新 `updatedAt`，避免仅点开查看导致列表排序跳动
6. **设置与备份弹窗（Settings / Export Modal）**
   - 显示/隐藏已完成项开关
   - 一键复制全部笔记（纯文本 / Markdown 格式）
   - **导出 JSON 备份**：原生端通过 `@capacitor/filesystem` 写入缓存目录并调用 `@capacitor/share` 调起系统分享（可存本地文件或发送到其他应用）；Web 端降级为浏览器文件下载
   - **恢复导入 JSON**：支持 `<input type="file" accept=".json,application/json">` 选文件导入，同时提供“粘贴 JSON 文本导入”兜底入口；导入前执行严格的 Schema 与字段类型校验
   - **导入冲突策略**：默认采用 **按 `id` 合并去重（冲突时保留 `updatedAt` 较新的记录）**，防止误覆盖现有数据；另提供“全量覆盖导入”选项（需二次确认）
7. **全局轻提示（Toast）**
   - 悬浮于底部输入栏上方，统一承接复制成功、导入结果统计、删除撤销（3 秒）及隐藏已完成时的勾选撤销

## 5. 建议目录结构
```text
quick-note/
├── android/                    # Capacitor 生成的 Android 原生工程
├── assets/                     # 原始图标（1024x1024）与启动页素材（供 @capacitor/assets 生成）
├── src/
│   ├── components/
│   │   ├── Header.tsx          # 顶部栏与搜索展开态
│   │   ├── FilterBar.tsx       # 分类标签筛选栏
│   │   ├── NoteCard.tsx        # 单条记事卡片（含长文本截断与快捷操作）
│   │   ├── NoteComposer.tsx    # 底部吸底快速输入框
│   │   ├── EditModal.tsx       # 单条编辑弹窗
│   │   ├── ExportModal.tsx     # 设置与导入/导出弹窗
│   │   └── Toast.tsx           # 全局轻提示与 3 秒撤销条
│   ├── hooks/
│   │   ├── useNotes.ts         # 记事增删改查、撤销恢复、排序与持久化状态
│   │   └── useBackButton.ts    # Android 返回键分层监听
│   ├── services/
│   │   ├── storage.ts          # 异步本地存储封装（V1 底层 localStorage + 容错）
│   │   └── native.ts           # 剪贴板、震动、状态栏、文件分享等 Capacitor 封装（含 Web 降级）
│   ├── utils/
│   │   ├── id.ts               # 唯一 ID 生成（兼容非 HTTPS 局域网调试环境）
│   │   ├── time.ts             # 相对时间格式化
│   │   └── backup.ts           # 排序、JSON 校验、合并去重与 Markdown 导出工具
│   ├── types/
│   │   └── note.ts             # TypeScript 类型定义
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css               # Tailwind 与移动端安全区样式
├── tests/
│   └── backup.test.ts          # Vitest 核心纯逻辑单测（排序、校验、合并、时间）
├── capacitor.config.ts
├── package.json
└── vite.config.ts
```

## 6. 移动端体验与 Android 避坑约束
- **视口与软键盘**：
  - 外层容器使用 `100dvh` 防止安卓软键盘弹起时布局错位。
  - 检查 `android/app/src/main/AndroidManifest.xml` 中 `MainActivity` 已设置 `android:windowSoftInputMode="adjustResize"`；如在部分国产 ROM 上仍出现输入框遮挡，引入 `@capacitor/keyboard` 监听键盘高度兜底。
- **安全区与 Edge-to-Edge 适配**：
  - `index.html` 的 viewport 必须包含 `viewport-fit=cover`（否则 `env(safe-area-inset-*)` 在 Android WebView 中可能恒为 `0px`）。
  - 预留 `env(safe-area-inset-top)` 与 `env(safe-area-inset-bottom)` 防止刘海屏/挖孔屏/底部手势条遮挡，并配合 `@capacitor/status-bar` 设置清晰的状态栏图标颜色（适配 Android 15+ 默认 Edge-to-Edge 行为）。
- **局域网调试与 Web 端降级**：
  - 在 `utils/id.ts` 中对 `crypto.randomUUID()` 做安全上下文判断与降级，避免真机通过局域网 HTTP 连 Vite 调试时报错。
  - 在 `services/native.ts` 中对所有 Capacitor 插件做平台与能力检测，确保在桌面浏览器中零报错预览开发。
- **返回键分层接管**：
  - 优先级顺序：关闭当前打开的弹窗（编辑/设置） → 收起已展开的搜索栏 → 在默认首页态弹出“再按一次退出”提示并在 2 秒内再次按返回键退出应用。

## 7. 分阶段开发与打包计划
- **Phase 0：Windows 环境准备与工具链校验**
  - 确认已安装 Node.js（LTS 20/22）、Android Studio、Android SDK 与匹配版本的 JDK（Capacitor 7 使用 JDK 21；Capacitor 6 使用 JDK 17）。
  - 配置并校验 `JAVA_HOME`、`ANDROID_HOME` 及 `platform-tools` 环境变量。
  - Android 真机开启“开发者选项 + USB 调试”，通过 `adb devices` 验证连接正常。
- **Phase 1：Web MVP 跑通与核心单测**
  - 初始化 Vite + React + TS + Tailwind + Vitest。
  - 完成数据模型、`storage.ts`（异步封装）、`utils/`、`useNotes.ts` 与全部 UI 组件（含 `Toast.tsx`）。
  - 编写并运行核心单测（排序规则、JSON Schema 校验、按 `id` 合并去重、非法数据容错、相对时间格式化）。
  - 在 Chrome 移动设备模拟模式下完整验证增删改查、撤销、置顶、搜索、筛选、导入/导出。
- **Phase 2：接入 Capacitor 与原生能力**
  - 安装 `@capacitor/core` / `@capacitor/cli` / `@capacitor/android` 及所需插件。
  - 配置 `capacitor.config.ts`（`appId: 'com.rainbow.quicknote'`、`appName: 'Rainbow简记'`、`webDir: 'dist'`）。
  - 接入剪贴板、轻震动、状态栏、文件分享导出与返回键分层监听。
- **Phase 3：Android 构建与真机专项调试**
  - 执行 `npm run build && npx cap sync android`。
  - 通过 Android Studio 构建 Debug `.apk` 并安装至真机，逐项完成第 8 节的真机验收清单。
- **Phase 4：正式签名发布闭环**
  - 准备 1024×1024 图标与启动页素材，使用 `@capacitor/assets` 一键生成全套 Android 图标与 Splash 资源。
  - 本地生成 `.jks` / `.keystore` 签名文件并在安全位置备份（**严禁提交至 Git**）。
  - 使用 `android/keystore.properties`（加入 `.gitignore`）配合 `android/app/build.gradle` 读取签名配置，明确维护 `versionCode` 与 `versionName`。
  - 构建签名 Release `.apk` 并实机安装验证，完成全流程闭环。

## 8. 真机验收清单（Definition of Done）
- [ ] **自动化检查**：`npm test` 全部通过，`npm run build` 零 TypeScript / 打包报错。
- [ ] **软键盘适配**：底部输入栏获取焦点、输入多行内容与收起键盘时，界面无遮挡、无错位，列表滚动顺畅。
- [ ] **安全区与状态栏**：顶部状态栏文字/图标与导航栏对比度清晰，刘海屏及底部手势条无内容重叠。
- [ ] **返回键层级**：弹窗 → 搜索栏 → 首页二次确认退出，三级链路均符合预期。
- [ ] **数据持久化**：强杀 App 进程并重启后，所有笔记、置顶状态、完成状态及上次选中标签均完整保留。
- [ ] **备份与恢复**：原生系统分享成功导出 JSON；卸载重装（或清空数据）后通过导入 JSON（文件或文本）完整恢复数据且合并去重正常。
- [ ] **Release 安装**：正式签名 `.apk` 可独立安装运行，应用名称、图标、启动页展示正确。
