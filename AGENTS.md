# AGENTS.md — 《简记（QuickNote Mobile）》AI 协作开发约束

> 本文档为本仓库中所有 AI 编程助手的**最高执行准则**。在规划、编码、重构、测试或执行命令前，必须先通读并严格遵守以下约束。

---

## 1. 权威文档来源（Source of Truth）

开始任何任务前，必须先查阅对应权威文档，**严禁凭空臆测需求、数据结构或视觉样式**：
1. **总体规划与阶段目标**：`code_artifact.md`
2. **产品功能与验收标准**：`docs/PRD.md`
3. **技术架构、接口与原生配置**：`docs/DEVELOPMENT.md`
4. **视觉规范、交互状态与组件规格**：`docs/UI_DESIGN.md`

若发现文档间存在不一致，或当前需求需要突破文档边界，**必须先暂停修改并向用户确认**，切勿私自变更范围或偷偷删改验收条件。

---

## 2. 绝对红线（严禁触碰）

### 2.1 V1 范围保护（Scope Guard）
**严禁私自引入以下 V1 非目标功能**（即使用户没提，也不要“顺手加上”）：
- 任何后端接口、数据库服务、用户注册/登录、云同步功能
- 富文本编辑器（Markdown 渲染编辑、文字加粗/颜色、多级列表）
- 文件夹/多级目录、自定义标签管理、图片/语音附件、闹钟提醒

### 2.2 依赖克制
- 严禁引入重型或不必要的第三方库（如 Redux/Zustand、MUI/AntD、Moment.js/Lodash、Axios 等）。
- 本项目使用轻量原生 React Hooks + Tailwind CSS + `lucide-react` + 规划书列出的最小化 Capacitor 插件即可；如需新增任何 `npm` 依赖，**必须提前说明理由并征得用户同意**。
- 严禁引入需要联网加载的外部资源（如 Google Fonts CDN、外链图标、统计脚本），App 必须 100% 离线可用。

### 2.3 安全与密钥红线
- 严禁将 `.jks`、`.keystore`、`android/keystore.properties` 或任何签名密码硬编码进代码或提交至 Git。
- 严禁使用 `as any`、`@ts-ignore`、`@ts-expect-error` 或删除/弱化单元测试断言来敷衍编译或测试报错。

---

## 3. 架构与编码铁律

1. **严格分层调用**：
   - `src/components/` 下的 UI 组件**严禁**直接访问 `localStorage` 或直接 `import @capacitor/*`。
   - 所有持久化必须经过 `src/services/storage.ts`；所有原生能力必须经过 `src/services/native.ts`。
2. **存储层必须全异步**：
   - `src/services/storage.ts` 即使底层使用 `localStorage`，对外接口也必须保持 `async / Promise` 签名，且读写均须包含 `try/catch` 容错与 Schema 版本号包装。
3. **原生能力必须支持 Web 降级**：
   - `src/services/native.ts` 中的每个方法都必须通过 `Capacitor.isNativePlatform()` 做环境判断，确保桌面浏览器（`npm run dev`）运行所有功能时零控制台报错。
4. **纯函数可测性**：
   - 排序规则、JSON 备份校验、按 `id` 合并去重、Markdown 导出、相对时间格式化、唯一 ID 生成必须放在 `src/utils/`，不得混写在 React 组件内部。
   - **禁止**在业务代码中裸调 `crypto.randomUUID()`，必须统一调用 `src/utils/id.ts`（兼容局域网非 HTTPS 调试环境）。
5. **关键交互不可漏**：
   - 输入与编辑保存前必须 `.trim()`，禁止保存纯空白。
   - 编辑弹窗未实质修改正文或标签时，**不得**更新 `updatedAt`。
   - 删除操作使用“立即移除 + 底部 3 秒撤销 Toast”；当 `showCompleted === false` 且勾选完成时，同步触发 3 秒撤销 Toast。
   - Android 导出 JSON 必须走 `@capacitor/filesystem` + `@capacitor/share`，**禁止**仅写 `<a download>` 应付原生端。
6. **UI 极简与反拥塞铁律**：
   - 严格遵循 `docs/UI_DESIGN.md` 中的纸感极简色板 Token、反拥塞量化红线、字体层级、4 行截断（`line-clamp-4`）、Bottom Sheet 弹窗形态及最小 `44×44px` 触控热区标准。
   - 严禁在单张卡片列表态同时平铺多个操作图标（统一收拢至单个 `···` 轻量操作菜单），严禁在底部输入栏上方常驻一整排标签色块，保持界面整洁舒缓、主体功能一眼可见。

---

## 4. 每一步的标准工作流（Step-by-Step Protocol）

AI 在执行每一次开发任务时，必须遵循以下 5 步闭环：

1. **范围对齐**：明确本次任务属于哪个 Phase（Phase 0 ~ Phase 4）及对应需求编号（如 `FR-01`），动手前先列出计划改动的文件清单。
2. **小步实现**：每次聚焦完成一个清晰的功能模块或修复，保持代码简洁可读，不做无关文件的顺手重构。
3. **补齐测试**：新增或修改 `src/utils/`、`src/services/storage.ts` 逻辑时，必须同步编写/更新 Vitest 单元测试。
4. **门禁校验（Mandatory）**：
   - 任何代码改动完成后，**必须执行** `npm test` 与 `npm run build`（含 TypeScript 类型检查），确认全部通过后才能向用户交付。
   - 涉及原生插件或原生配置改动时，额外核对 `npx cap sync android` 执行结果。
5. **透明汇报与文档同步**：
   - 如实汇报修改的文件、验证命令及结果、以及尚未在真机验证的部分（**绝不伪造真机运行结果**）。
   - 若用户要求变更了需求、数据结构或设计规范，同步更新对应 `docs/*.md` 文档。

---

## 5. Windows 与 Android 实战注意事项

- **Shell 环境**：本工作区运行在 Windows PowerShell 下，执行命令时优先使用跨平台 npm scripts 或 PowerShell 原生命令，避免假设 POSIX 工具（如 `rm -rf`、`grep`、`sed`）。
- **Android 视口与安全区**：保持 `index.html` 的 `viewport-fit=cover`、`100dvh` 布局、`env(safe-area-inset-top/bottom)` 以及 `AndroidManifest.xml` 中的 `adjustResize`，切勿随意改为 `100vh` 或移除安全区留白。
- **包名规范**：初始化 Capacitor 时，向用户确认个人 `appId` 命名空间，不要长期保留 `com.example.*`。

---

## 6. 变更与提交建议

- 仅在用户明确要求时执行 `git commit` / `git push`。
- 推荐提交信息格式（Conventional Commits）：
  - `feat: 实现底部快速输入栏与标签记忆功能`
  - `fix: 修复隐藏已完成态勾选后的撤销恢复逻辑`
  - `test: 补充 JSON 导入合并去重与脏数据校验单测`
  - `docs: 更新 UI 设计文档与开发规范`
