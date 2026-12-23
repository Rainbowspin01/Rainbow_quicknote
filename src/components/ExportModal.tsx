import { useRef, useState, type ChangeEvent } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  FileText,
  Monitor,
  Moon,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import type { AppSettings, NoteItem } from '../types/note';
import type { ImportMode } from '../hooks/useNotes';
import type { ThemeMode } from '../services/storage';
import {
  createBackupPayload,
  formatBackupFilename,
  formatNotesAsMarkdown,
} from '../utils/backup';
import { nativeService } from '../services/native';

interface ExportModalProps {
  isOpen: boolean;
  notes: NoteItem[];
  settings: AppSettings;
  themeMode: ThemeMode;
  onChangeThemeMode: (mode: ThemeMode) => void;
  onClose: () => void;
  onToggleShowCompleted: (showCompleted: boolean) => void;
  onToggleHaptics: (hapticsEnabled: boolean) => void;
  onImportJson: (jsonText: string, mode: ImportMode) => Promise<unknown>;
  onNotify: (message: string) => void;
}

const THEME_OPTIONS: readonly { key: ThemeMode; label: string }[] = [
  { key: 'system', label: '跟随系统' },
  { key: 'light', label: '浅色' },
  { key: 'dark', label: '深色' },
] as const;

function ThemeIcon({ mode }: { mode: ThemeMode }) {
  const props = { size: 14, strokeWidth: 1.75 };
  if (mode === 'light') return <Sun {...props} />;
  if (mode === 'dark') return <Moon {...props} />;
  return <Monitor {...props} />;
}

export function ExportModal({
  isOpen,
  notes,
  settings,
  themeMode,
  onChangeThemeMode,
  onClose,
  onToggleShowCompleted,
  onToggleHaptics,
  onImportJson,
  onNotify,
}: ExportModalProps) {
  const [importMode, setImportMode] = useState<ImportMode>('merge');
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pastedJson, setPastedJson] = useState('');
  const [pendingOverwriteJson, setPendingOverwriteJson] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleClose = () => {
    setPendingOverwriteJson(null);
    setErrorText(null);
    onClose();
  };

  const handleCopyAllMarkdown = async () => {
    const markdown = formatNotesAsMarkdown(notes);
    const ok = await nativeService.copyText(markdown);
    onNotify(ok ? '已复制全部笔记（Markdown）' : '复制失败，请稍后重试');
  };

  const handleExportJson = async () => {
    try {
      const payload = createBackupPayload(notes, settings);
      const jsonStr = JSON.stringify(payload, null, 2);
      const filename = formatBackupFilename(payload.exportedAt);
      const result = await nativeService.exportJsonFile(filename, jsonStr);
      if (result === 'exported') {
        onNotify('JSON 备份已导出');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : '导出失败';
      setErrorText(message);
    }
  };

  const runImport = async (jsonText: string, mode: ImportMode) => {
    setErrorText(null);
    try {
      await onImportJson(jsonText, mode);
      setPastedJson('');
      setPendingOverwriteJson(null);
      setShowPasteBox(false);
      onClose();
    } catch (error) {
      const message = error instanceof Error ? error.message : '导入失败，请检查 JSON 格式';
      setErrorText(message);
    }
  };

  const handleIncomingJson = (jsonText: string) => {
    setErrorText(null);
    if (importMode === 'overwrite') {
      setPendingOverwriteJson(jsonText);
      return;
    }
    void runImport(jsonText, 'merge');
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      handleIncomingJson(text);
    } catch {
      setErrorText('读取文件失败，可尝试使用下方粘贴 JSON 文本恢复');
    }
  };

  return (
    <div
      className="animate-fade-in modal-backdrop z-50 flex items-end justify-center bg-[var(--scrim)]"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="设置与备份"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-sheet-up safe-bottom flex max-h-[92%] w-full max-w-lg flex-col rounded-t-3xl border-t border-[var(--border-hairline)] bg-[var(--bg-modal-muted)]"
      >
        <div className="flex justify-center pt-2.5">
          <div className="h-1 w-9 rounded-full bg-[var(--handle-bar)]" />
        </div>

        <div className="flex h-12 items-center justify-between px-5">
          <span className="text-[16px] font-semibold text-[var(--text-primary)]">
            设置与备份
          </span>
          <button
            type="button"
            onClick={handleClose}
            aria-label="关闭设置"
            className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors active:bg-[var(--bg-active)]"
          >
            <X size={20} strokeWidth={1.75} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 pb-4 pt-1">
          <section aria-label="外观主题">
            <h2 className="mb-2 px-1 text-[12px] font-medium tracking-wide text-[var(--text-secondary)]">
              外观主题
            </h2>
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
              <div
                role="radiogroup"
                aria-label="切换外观主题"
                className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--bg-input)] p-1"
              >
                {THEME_OPTIONS.map((option) => {
                  const isSelected = themeMode === option.key;
                  return (
                    <button
                      key={option.key}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => onChangeThemeMode(option.key)}
                      className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg text-[13px] transition-all ${
                        isSelected
                          ? 'bg-white font-medium text-[#1F1E1C] shadow-[0_1px_2px_rgba(0,0,0,0.06)] dark:bg-[#EEF0FF] dark:text-[#141622]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <ThemeIcon mode={option.key} />
                      <span>{option.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <section aria-label="交互与显示">
            <h2 className="mb-2 px-1 text-[12px] font-medium tracking-wide text-[var(--text-secondary)]">
              交互与显示
            </h2>
            <div className="divide-y divide-[var(--border-hairline)] rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4">
              <div className="flex min-h-[54px] items-center justify-between py-2">
                <div>
                  <p className="text-[15px] text-[var(--text-primary)]">显示已完成记事</p>
                  <p className="text-[12px] text-[var(--text-secondary)]">
                    关闭后仅展示未完成条目
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.showCompleted}
                  aria-label="切换显示已完成记事"
                  onClick={() => onToggleShowCompleted(!settings.showCompleted)}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                    settings.showCompleted
                      ? 'bg-[var(--accent-primary)]'
                      : 'bg-[var(--switch-off)]'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 rounded-full shadow-sm transition-transform ${
                      settings.showCompleted
                        ? 'translate-x-6 bg-[var(--accent-primary-text)]'
                        : 'translate-x-1 bg-white'
                    }`}
                  />
                </button>
              </div>

              <div className="flex min-h-[54px] items-center justify-between py-2">
                <div>
                  <p className="text-[15px] text-[var(--text-primary)]">触感震动反馈</p>
                  <p className="text-[12px] text-[var(--text-secondary)]">
                    开启后在勾选、置顶及左右滑切页时轻震动
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.hapticsEnabled}
                  aria-label="切换触感震动反馈"
                  onClick={() => onToggleHaptics(!settings.hapticsEnabled)}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                    settings.hapticsEnabled
                      ? 'bg-[var(--accent-primary)]'
                      : 'bg-[var(--switch-off)]'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 rounded-full shadow-sm transition-transform ${
                      settings.hapticsEnabled
                        ? 'translate-x-6 bg-[var(--accent-primary-text)]'
                        : 'translate-x-1 bg-white'
                    }`}
                  />
                </button>
              </div>
            </div>
          </section>

          <section aria-label="备份与导出">
            <h2 className="mb-2 px-1 text-[12px] font-medium tracking-wide text-[var(--text-secondary)]">
              备份与导出
            </h2>
            <div className="divide-y divide-[var(--border-hairline)] rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
              <button
                type="button"
                onClick={() => void handleCopyAllMarkdown()}
                className="flex min-h-[54px] w-full items-center justify-between px-4 py-2.5 text-left transition-colors active:bg-[var(--bg-hover)]"
              >
                <div className="flex items-center gap-3">
                  <Copy size={18} strokeWidth={1.75} className="text-[var(--text-secondary)]" />
                  <div>
                    <p className="text-[15px] text-[var(--text-primary)]">复制全部笔记</p>
                    <p className="text-[12px] text-[var(--text-secondary)]">
                      共 {notes.length} 条 · Markdown 纯文本格式
                    </p>
                  </div>
                </div>
                <ChevronRight size={17} strokeWidth={1.75} className="text-[var(--text-muted)]" />
              </button>

              <button
                type="button"
                onClick={() => void handleExportJson()}
                className="flex min-h-[54px] w-full items-center justify-between px-4 py-2.5 text-left transition-colors active:bg-[var(--bg-hover)]"
              >
                <div className="flex items-center gap-3">
                  <Download
                    size={18}
                    strokeWidth={1.75}
                    className="text-[var(--text-secondary)]"
                  />
                  <div>
                    <p className="text-[15px] text-[var(--text-primary)]">导出 JSON 备份</p>
                    <p className="text-[12px] text-[var(--text-secondary)]">
                      含完整记事与偏好设置，可用于跨机迁移
                    </p>
                  </div>
                </div>
                <ChevronRight size={17} strokeWidth={1.75} className="text-[var(--text-muted)]" />
              </button>
            </div>
          </section>

          <section aria-label="数据恢复">
            <h2 className="mb-2 px-1 text-[12px] font-medium tracking-wide text-[var(--text-secondary)]">
              数据恢复
            </h2>
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
              <div className="border-b border-[var(--border-hairline)] px-4 py-3">
                <p className="mb-2 text-[13px] text-[var(--text-secondary)]">导入方式</p>
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--bg-input)] p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setImportMode('merge');
                      setPendingOverwriteJson(null);
                    }}
                    className={`min-h-[36px] rounded-lg text-[13px] font-medium transition-colors ${
                      importMode === 'merge'
                        ? 'bg-white text-[#1F1E1C] shadow-[0_1px_2px_rgba(0,0,0,0.05)] dark:bg-[#EEF0FF] dark:text-[#141622]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    合并去重（推荐）
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportMode('overwrite')}
                    className={`min-h-[36px] rounded-lg text-[13px] font-medium transition-colors ${
                      importMode === 'overwrite'
                        ? 'bg-white text-[var(--accent-danger)] shadow-[0_1px_2px_rgba(0,0,0,0.05)] dark:bg-[var(--bg-danger-soft)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    全量覆盖
                  </button>
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={(e) => void handleFileChange(e)}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex min-h-[54px] w-full items-center justify-between border-b border-[var(--border-hairline)] px-4 py-2.5 text-left transition-colors active:bg-[var(--bg-hover)]"
              >
                <div className="flex items-center gap-3">
                  <Upload size={18} strokeWidth={1.75} className="text-[var(--text-secondary)]" />
                  <div>
                    <p className="text-[15px] text-[var(--text-primary)]">从 JSON 文件恢复</p>
                    <p className="text-[12px] text-[var(--text-secondary)]">
                      选择之前导出的 .json 备份文件
                    </p>
                  </div>
                </div>
                <ChevronRight size={17} strokeWidth={1.75} className="text-[var(--text-muted)]" />
              </button>

              <div>
                <button
                  type="button"
                  onClick={() => setShowPasteBox((prev) => !prev)}
                  aria-expanded={showPasteBox}
                  className="flex min-h-[50px] w-full items-center justify-between px-4 py-2.5 text-left transition-colors active:bg-[var(--bg-hover)]"
                >
                  <div className="flex items-center gap-3">
                    <FileText
                      size={18}
                      strokeWidth={1.75}
                      className="text-[var(--text-secondary)]"
                    />
                    <span className="text-[14px] text-[var(--text-secondary)]">
                      粘贴 JSON 文本恢复
                    </span>
                  </div>
                  <ChevronDown
                    size={17}
                    strokeWidth={1.75}
                    className={`text-[var(--text-muted)] transition-transform ${
                      showPasteBox ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {showPasteBox && (
                  <div className="space-y-2.5 px-4 pb-4 pt-1">
                    <textarea
                      rows={4}
                      value={pastedJson}
                      onChange={(e) => setPastedJson(e.target.value)}
                      placeholder='粘贴 JSON 备份内容，例如 {"schemaVersion": 1, ...}'
                      className="w-full resize-none rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-input)] p-3 font-mono text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={pastedJson.trim().length === 0}
                      onClick={() => handleIncomingJson(pastedJson)}
                      className={`min-h-[42px] w-full rounded-xl text-[14px] font-medium transition-colors ${
                        pastedJson.trim().length > 0
                          ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)] active:opacity-85'
                          : 'cursor-not-allowed bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                      }`}
                    >
                      解析并恢复
                    </button>
                  </div>
                )}
              </div>
            </div>

            {pendingOverwriteJson !== null && (
              <div className="mt-3 rounded-2xl border border-[var(--accent-danger)]/30 bg-[var(--bg-danger-soft)] p-3.5">
                <p className="text-[13px] leading-relaxed text-[var(--text-danger-deep)]">
                  确认使用该备份<strong>全量覆盖</strong>本地现有的 {notes.length}{' '}
                  条记事？覆盖后原有未备份内容将无法找回。
                </p>
                <div className="mt-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingOverwriteJson(null)}
                    className="min-h-[38px] rounded-xl bg-[var(--bg-surface)] px-3.5 text-[13px] font-medium text-[var(--text-secondary)]"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={() => void runImport(pendingOverwriteJson, 'overwrite')}
                    className="min-h-[38px] rounded-xl bg-[var(--accent-danger)] px-3.5 text-[13px] font-medium text-white active:opacity-85"
                  >
                    确认覆盖
                  </button>
                </div>
              </div>
            )}

            {errorText && (
              <p className="mt-2.5 px-1 text-[13px] text-[var(--accent-danger)]" role="alert">
                {errorText}
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
