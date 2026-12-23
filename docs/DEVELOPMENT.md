# 项目开发文档（Tech Spec）：简记（QuickNote Mobile）v1.0

> **文档状态**：V1 定稿（基于 [code_artifact.md](../code_artifact.md) v2）  
> **关联文档**：[产品需求文档](./PRD.md) ｜ [UI 设计文档](./UI_DESIGN.md) ｜ [AI 协作约束](../AGENTS.md)

---

## 1. 开发环境与工具链基线（Phase 0）

### 1.1 环境版本矩阵（Windows PC）
| 工具 | 推荐版本 | 说明 |
| :--- | :--- | :--- |
| **Node.js** | LTS `20.x` 或 `22.x` | 前端构建与 Capacitor CLI 运行环境 |
| **包管理器** | `npm`（随 Node 内置） | 保持单一锁文件 `package-lock.json` |
| **前端核心** | Vite 6 + React 19 + TypeScript 5 | 严格模式 `strict: true` |
| **样式方案** | Tailwind CSS（v4 或 v3）+ `lucide-react` | 纯本地打包，零外部字体/图标 CDN 依赖 |
| **单元测试** | Vitest | 仅测试 `src/utils/` 与 `src/services/storage.ts` 核心逻辑 |
| **跨端壳** | Capacitor 7（Android） | **Capacitor 7 需 JDK 21**；若本机固定为 JDK 17 则统一使用 Capacitor 6 |
| **Android 工具** | Android Studio + Android SDK（API 35）+ Platform Tools | Gradle 构建、真机 `adb` 调试与签名打包 |

### 1.2 Windows 环境自检命令（PowerShell）
```powershell
node -v
npm -v
java -version
echo "JAVA_HOME=$env:JAVA_HOME"
echo "ANDROID_HOME=$env:ANDROID_HOME"
adb devices
```
> 确保 `JAVA_HOME` 指向对应版本 JDK（如 Android Studio 内置 JBR 或独立 Temurin JDK 21），`ANDROID_HOME` 指向本地 Android SDK 目录，并将 `%ANDROID_HOME%\platform-tools` 加入 `PATH`。

---

## 2. 系统架构与分层约束

项目严格采用 **四层单向依赖架构**，禁止跨层调用：

```mermaid
flowchart TB
    UI["UI 组件层<br/>src/components/* + App.tsx"]
    Hooks["状态与交互编排层<br/>src/hooks/useNotes.ts, useBackButton.ts"]
    Utils["纯函数逻辑层<br/>src/utils/id.ts, time.ts, backup.ts"]
    Services["平台与持久化适配层<br/>src/services/storage.ts, native.ts"]
    Platform["底层运行环境<br/>localStorage / Capacitor Plugins / Android WebView"]

    UI --> Hooks
    UI --> Utils
    Hooks --> Services
    Hooks --> Utils
    Services --> Platform
```

### 分层铁律
1. **UI 组件层**：只负责渲染和触发回调，**严禁**直接访问 `localStorage` 或直接 `import @capacitor/*`。
2. **Hooks 层**：统一维护 `notes`、`settings`、`toast`、撤销快照与持久化调度。
3. **Utils 层**：必须是**无副作用纯函数**，不依赖 React 或浏览器原生插件，确保 100% 可由 Vitest 单元测试覆盖。
4. **Services 层**：隔离所有存储与 Capacitor 原生 API，对 Web 浏览器环境提供无报错降级实现。

---

## 3. 目录结构与模块职责

```text
quick-note/
├── android/                    # Capacitor 生成的 Android 原生工程（提交源码，忽略构建产物与密钥）
├── assets/                     # 1024x1024 icon.png 与 splash.png（供 @capacitor/assets 生成）
├── src/
│   ├── components/
│   │   ├── Header.tsx          # 顶部标题、计数、搜索展开栏、设置入口
│   │   ├── FilterBar.tsx       # 5 项横向分类标签筛选栏
│   │   ├── NoteCard.tsx        # 记事卡片（待办/灵感/备忘共用）
│   │   ├── NoteComposer.tsx    # 记事底部单行输入胶囊
│   │   ├── ExpenseDashboard.tsx # 消费统计概览卡 + 纯 SVG 圆环统计盘（今日/本周/本月/全部）
│   │   ├── ExpenseCard.tsx     # 消费专属账单明细卡片（类型图标 + 项目 + 等宽金额 + ···）
│   │   ├── ExpenseComposer.tsx # 消费底部单行速记胶囊（分类 + 项目 + ¥金额）
│   │   ├── ExpenseEditModal.tsx # 消费专属编辑抽屉（项目/金额/类型/备注）
│   │   ├── EditModal.tsx       # 记事底部抽屉式编辑弹窗
│   │   ├── ExportModal.tsx     # 底部抽屉式设置、复制全部与 JSON 导入/导出弹窗
│   │   ├── CalendarModal.tsx   # 底部抽屉式月历（固定 42 格、记事模式显条数/消费模式显金额）
│   │   ├── TemplateModal.tsx   # 底部抽屉式模板速填弹窗
│   │   └── Toast.tsx           # 全局悬浮提示条（含 3 秒撤销按钮）
│   ├── hooks/
│   │   ├── useNotes.ts         # 记事 CRUD、置顶、完成态、撤销恢复、异步加载与保存
│   │   └── useBackButton.ts    # Android 返回键分层接管（弹窗 → 搜索 → 二次确认退出）
│   ├── services/
│   │   ├── storage.ts          # 异步 StorageService 实现（V1 基于 localStorage + 容错）
│   │   └── native.ts           # Clipboard / Haptics / StatusBar / Share / Filesystem 封装与降级
│   ├── utils/
│   │   ├── id.ts               # 安全上下文兼容的唯一 ID 生成器
│   │   ├── time.ts             # 相对时间格式化器
│   │   ├── date.ts             # 本地日期键、月历网格生成、按创建日统计条数与日期分组工具
│   │   ├── expense.ts          # 消费金额整数分汇总、今日/本周/本月/全部统计、圆盘占比与旧文本兜底解析
│   │   ├── template.ts         # 四类记事模板配置与纯文本拼装纯函数
│   │   └── backup.ts           # 排序函数（支持 3 种模式）、JSON Schema 校验（兼容旧 shopping 标签）、按 id 合并去重、Markdown 导出
│   ├── types/
│   │   └── note.ts             # 全局 TypeScript 接口与常量定义
│   ├── App.tsx                 # 单页主容器、弹窗与 Toast 状态编排
│   ├── main.tsx                # React 挂载入口与状态栏初始化
│   └── index.css               # Tailwind 引入、CSS Token、安全区与 100dvh 样式
├── tests/
│   └── backup.test.ts          # Vitest 核心单测（排序、校验、合并、ID、时间、容错）
├── capacitor.config.ts
├── index.html                  # 必须配置 viewport-fit=cover
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## 4. 核心接口与实现规范

### 4.1 核心类型契约（`src/types/note.ts`）
```ts
export type NoteTag = 'todo' | 'idea' | 'expense' | 'memo'; // 兼容旧存储/备份中的 'shopping' 自动迁移为 'expense'

export type FilterTag = 'all' | NoteTag;

export type SortMode = 'default' | 'date_desc' | 'date_asc';

export type AppSection = 'notes' | 'expense';

export type ExpenseCategory =
  | 'food'
  | 'daily'
  | 'transport'
  | 'shopping'
  | 'entertainment'
  | 'other';

export type ExpensePeriod = 'today' | 'week' | 'month' | 'all';

export interface ExpenseMeta {
  amount: number;
  category: ExpenseCategory;
  note?: string;
}

export interface NoteItem {
  id: string;
  content: string;
  tag: NoteTag;
  isPinned: boolean;
  isDone: boolean;
  createdAt: number;
  updatedAt: number;
  expense?: ExpenseMeta; // 仅 tag === 'expense' 时可选挂载的结构化消费数据
}

export interface AppSettings {
  lastUsedTag: NoteTag;
  showCompleted: boolean;
  sortMode: SortMode; // 默认 'default'，兼容旧存储与旧 v1 备份（缺省回退 'default'）
}

export interface BackupPayload {
  schemaVersion: 1;
  exportedAt: number;
  notes: NoteItem[];
  settings: AppSettings;
}

export interface StorageService {
  loadNotes(): Promise<NoteItem[]>;
  saveNotes(notes: NoteItem[]): Promise<void>;
  loadSettings(): Promise<AppSettings>;
  saveSettings(settings: AppSettings): Promise<void>;
}

export interface ImportSummary {
  added: number;
  updated: number;
  skipped: number;
  total: number;
}

export interface ToastMessage {
  id: string;
  text: string;
  actionLabel?: string;
  onAction?: () => void;
  durationMs?: number; // 默认 3000ms
}
```

### 4.2 异步本地存储规范（`src/services/storage.ts`）
- **存储 Key 命名**：
  - `quicknote:notes:v1`：存储 `{ schemaVersion: 1, data: NoteItem[] }`
  - `quicknote:settings:v1`：存储 `{ schemaVersion: 1, data: AppSettings }`
- **容错要求**：
  - `loadNotes()` / `loadSettings()` 内部必须包裹 `try/catch`，当 JSON 解析失败或结构异常时记录 `console.warn` 并返回默认安全值（`[]` / `{ lastUsedTag: 'todo', showCompleted: true }`），绝不抛出未捕获异常。
  - `saveNotes()` / `saveSettings()` 捕获 `QuotaExceededError` 并向上返回明确错误，由 UI 通过 Toast 提示用户。
- **异步签名**：即使底层调用同步 `localStorage`，方法仍声明为 `async`，确保未来迁移 `@capacitor/preferences` 时 `useNotes.ts` 零重构。

### 4.3 原生能力与 Web 降级矩阵（`src/services/native.ts`）
使用 `Capacitor.isNativePlatform()` 进行运行时判断：

| 封装函数 | Android 原生实现 | 桌面 Web 浏览器降级实现 |
| :--- | :--- | :--- |
| `copyText(text)` | `@capacitor/clipboard` `Clipboard.write({ string: text })` | `navigator.clipboard.writeText(text)`（非 HTTPS 兜底 `textarea + execCommand('copy')`） |
| `triggerHaptic()` | `@capacitor/haptics` `Haptics.impact({ style: ImpactStyle.Light })` | 静默空操作（No-op） |
| `syncStatusBar(isDark)` | `@capacitor/status-bar` 随深浅色主题切换状态栏背景与图标深浅（浅色底配深色图标 `Style.Light`，深色底 `#12131A` 配浅色图标 `Style.Dark`） | 静默空操作（No-op） |
| `exportJsonFile(filename, jsonStr)` | `@capacitor/filesystem` 写入 `Directory.Cache` → `@capacitor/share` `Share.share({ files: [uri] })` | 生成 `Blob` + 动态 `<a download={filename}>` 触发浏览器下载 |
| `exitApp()` | `@capacitor/app` `App.exitApp()` | 静默空操作（提示已处于首页） |

### 4.4 纯函数工具规范（`src/utils/`）
- **`id.ts`**：
  ```ts
  export function generateId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `qn_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }
  ```
- **`backup.ts`**：
  - `sortNotes(notes: NoteItem[]): NoteItem[]`：返回新数组（不原地修改），严格按 `isPinned (desc)` → `isDone (asc)` → `updatedAt (desc)` 排序。
  - `validateBackupPayload(raw: unknown): BackupPayload`：严格校验对象结构、`schemaVersion === 1`、`notes` 数组内每项必填字段类型及 `tag` 枚举合法性；非法则抛出带中文说明的 `Error`。
  - `mergeNotes(existing: NoteItem[], incoming: NoteItem[]): { notes: NoteItem[]; summary: ImportSummary }`：按 `id` 建立索引；新 `id` 直接加入（`added++`）；同 `id` 仅当 `incoming.updatedAt > existing.updatedAt` 时覆盖（`updated++`），否则保留原记录（`skipped++`）。
  - `formatNotesAsMarkdown(notes: NoteItem[]): string`：按标签/排序输出简洁可读的 Markdown 清单文本。
- **`time.ts`**：
  - `formatRelativeTime(timestamp: number, now?: number): string`：注入可选 `now` 参数方便单测，支持 `< 1min`（`刚刚`）、`< 60min`（`X分钟前`）、当天（`今天 HH:mm`）、昨天（`昨天 HH:mm`）、更早（`YYYY-MM-DD`）。

---

## 5. Capacitor 与 Android 原生配置规范

### 5.1 `capacitor.config.ts`
```ts
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.rainbow.quicknote',
  appName: 'Rainbow简记',
  webDir: 'dist',
  android: {
    // 由 MainActivity.java 统一接管 systemBars + displayCutout + ime（软键盘）insets，避免默认 Edge-to-Edge 吞掉 IME 导致键盘遮挡输入框
    adjustMarginsForEdgeToEdge: 'disable',
  },
  plugins: {
    StatusBar: {
      overlaysWebView: false,
    },
  },
};

export default config;
```

### 5.2 `index.html` 与安全区样式
- `index.html` 必须包含：
  ```html
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  ```
- `src/index.css` 根容器使用 `height: 100dvh; overflow: hidden;` 配合内部列表区 `flex-1 overflow-y-auto overscroll-contain`，顶部栏预留 `padding-top: env(safe-area-inset-top)`，底部输入栏预留 `padding-bottom: env(safe-area-inset-bottom)`。

### 5.3 `AndroidManifest.xml` 检查项
确认 `android/app/src/main/AndroidManifest.xml` 中 `MainActivity` 保留：
```xml
android:windowSoftInputMode="adjustResize"
```
若真机测试中部分国产 ROM 仍出现底部输入框被遮挡，再按需引入 `@capacitor/keyboard` 并监听键盘事件微调。

### 5.4 图标与启动页自动生成
在 `assets/` 放置 `icon-only.png`（1024×1024）、`icon-foreground.png`、`icon-background.png`（可选）与 `splash.png`（2732×2732），执行：
```powershell
npx @capacitor/assets generate --android
```

---

## 6. 测试策略与校验命令

### 6.1 必测单元测试清单（`tests/backup.test.ts`）
1. **三级排序**：置顶已完成 vs 未置顶未完成、同组内按 `updatedAt` 倒序、不污染原数组。
2. **JSON Schema 校验**：合法 v1 备份通过；缺失字段、非法 `tag`、错误版本号、非 JSON 字符串抛出可读错误。
3. **合并去重**：纯新增、同 ID 较新覆盖、同 ID 较旧跳过，且 `ImportSummary` 计数准确。
4. **相对时间格式化**：覆盖 `刚刚`、`分钟前`、`今天`、`昨天`、`历史日期` 边界。
5. **ID 生成降级**：验证 `generateId()` 输出非空且连续调用无碰撞。
6. **存储容错**：模拟 `localStorage` 存有损坏 JSON 字符串时，`loadNotes()` 安全返回 `[]`。

### 6.2 日常开发与同步命令
```powershell
# 本地开发预览（桌面浏览器）
npm run dev

# 局域网真机热调试（需配合真机同 Wi-Fi）
npm run dev -- --host

# 运行核心单元测试
npm test

# TypeScript 类型检查 + 生产打包
npm run build

# 同步前端构建产物与插件到 Android 原生工程
npx cap sync android

# 用 Android Studio 打开原生工程进行真机调试 / 构建 APK
npx cap open android
```

---

## 7. Release 签名与安全发布规范（Phase 4）

### 7.1 生成本地签名密钥（仅生成一次，务必多处安全备份）
```powershell
keytool -genkey -v -keystore quicknote-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias quicknote
```
> **安全红线**：严禁将 `.jks` / `.keystore` 文件或密码提交至 Git 仓库。建议将 `.jks` 放在项目目录之外或受 `.gitignore` 严格忽略的路径。

### 7.2 `android/keystore.properties`（必须加入 `.gitignore`）
```properties
storeFile=../../keys/quicknote-release.jks
storePassword=YOUR_STORE_PASSWORD
keyAlias=quicknote
keyPassword=YOUR_KEY_PASSWORD
```
在 `android/app/build.gradle` 中按条件读取 `keystore.properties` 配置 `signingConfigs.release`，每次发版前递增 `versionCode`（整数，如 `1 → 2`）并更新 `versionName`（语义化版本，如 `1.0.0`）。

### 7.3 `.gitignore` 必含项
```gitignore
node_modules/
dist/
*.jks
*.keystore
android/keystore.properties
android/app/build/
android/.gradle/
android/local.properties
```

---

## 8. 分阶段交付门禁（Phase 0 ~ Phase 4）

| 阶段 | 核心交付物 | 阶段通关门禁 |
| :--- | :--- | :--- |
| **Phase 0** | 环境就绪 | `node -v`、`java -version`、`adb devices` 全部正常 |
| **Phase 1** | Web MVP + 单测 | `npm test` 全绿 + `npm run build` 零错 + Chrome 移动端全流程验证通过 |
| **Phase 2** | Capacitor 集成 | `npx cap sync android` 成功，全部原生插件及 Web 降级无报错 |
| **Phase 3** | Debug APK 真机验收 | 通过 [code_artifact.md](../code_artifact.md) 第 8 节前 6 项真机验收清单 |
| **Phase 4** | Release 签名发布 | 图标/启动页完整，签名 Release `.apk` 在真机独立安装运行通过 |
