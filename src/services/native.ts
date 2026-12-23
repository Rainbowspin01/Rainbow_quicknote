import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Clipboard } from '@capacitor/clipboard';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Share } from '@capacitor/share';
import { StatusBar, Style } from '@capacitor/status-bar';

export type ExportFileResult = 'exported' | 'cancelled';

/**
 * 原生能力与 Web 降级适配层：
 * - Android 原生端统一桥接 Capacitor 7 插件
 * - 桌面 Web 浏览器环境自动平滑降级，保证零控制台报错
 */
export function isNativePlatform(): boolean {
  return Capacitor.isNativePlatform();
}

function fallbackCopyText(text: string): boolean {
  if (typeof document === 'undefined') return false;
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', 'true');
  textarea.style.position = 'fixed';
  textarea.style.left = '-9999px';
  textarea.style.top = '0';
  document.body.appendChild(textarea);
  textarea.select();
  let success = false;
  try {
    success = document.execCommand('copy');
  } catch {
    success = false;
  } finally {
    document.body.removeChild(textarea);
  }
  return success;
}

function isShareCanceledError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return /cancel/i.test(error.message);
}

let hapticsEnabled = true;

export const nativeService = {
  setHapticsEnabled(enabled: boolean): void {
    hapticsEnabled = enabled;
  },

  isHapticsEnabled(): boolean {
    return hapticsEnabled;
  },

  async copyText(text: string): Promise<boolean> {
    if (isNativePlatform()) {
      try {
        await Clipboard.write({ string: text });
        return true;
      } catch {
        // 原生剪贴板异常时回退 Web 逻辑兜底
      }
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        return fallbackCopyText(text);
      }
    }
    return fallbackCopyText(text);
  },

  async triggerHaptic(enabledOverride?: boolean): Promise<void> {
    const allowed = enabledOverride !== undefined ? enabledOverride : hapticsEnabled;
    if (!allowed) return;

    if (isNativePlatform()) {
      try {
        await Haptics.impact({ style: ImpactStyle.Light });
      } catch {
        // 忽略不支持震动马达或静音模式的设备异常
      }
      return;
    }

    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(10);
      } catch {
        // 桌面浏览器可能限制震动权限，静默忽略
      }
    }
  },

  async syncStatusBar(isDark: boolean): Promise<void> {
    if (!isNativePlatform()) return;

    try {
      // Style.Dark = 深色背景配浅色图标；Style.Light = 浅色背景配深色图标
      await StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light });
    } catch {
      // 忽略部分系统版本状态栏调用异常
    }

    try {
      await StatusBar.setBackgroundColor({
        color: isDark ? '#12131A' : '#F6F6F3',
      });
    } catch {
      // Android 15+ Edge-to-Edge 模式下可能忽略背景色设置
    }
  },

  async initStatusBar(isDark?: boolean): Promise<void> {
    const resolvedDark =
      isDark ?? (typeof document !== 'undefined' && document.documentElement.classList.contains('dark'));
    await this.syncStatusBar(resolvedDark);
  },

  async exportJsonFile(filename: string, jsonStr: string): Promise<ExportFileResult> {
    if (isNativePlatform()) {
      const { uri } = await Filesystem.writeFile({
        path: filename,
        data: jsonStr,
        directory: Directory.Cache,
        encoding: Encoding.UTF8,
      });

      try {
        await Share.share({
          title: 'Rainbow简记 JSON 备份',
          dialogTitle: '导出 JSON 备份',
          files: [uri],
        });
        return 'exported';
      } catch (error) {
        if (isShareCanceledError(error)) {
          return 'cancelled';
        }
        throw new Error('调起系统分享失败，请稍后重试');
      }
    }

    if (typeof document === 'undefined' || typeof URL === 'undefined') {
      throw new Error('当前环境不支持文件导出');
    }

    const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return 'exported';
  },

  async exitApp(): Promise<void> {
    if (!isNativePlatform()) return;
    try {
      await App.exitApp();
    } catch {
      // 静默忽略
    }
  },

  async registerBackButtonListener(handler: () => void): Promise<() => void> {
    if (!isNativePlatform()) {
      return () => {};
    }

    try {
      const listenerHandle = await App.addListener('backButton', () => {
        handler();
      });
      return () => {
        void listenerHandle.remove();
      };
    } catch {
      return () => {};
    }
  },
};
