import { useCallback, useEffect, useState } from 'react';
import { nativeService } from '../services/native';
import { storageService, type ThemeMode } from '../services/storage';

export type ResolvedTheme = 'light' | 'dark';

function getSystemIsDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function readInitialThemeModeFromDom(): ThemeMode {
  if (typeof document === 'undefined') return 'system';
  const mode = document.documentElement.dataset.themeMode;
  if (mode === 'light' || mode === 'dark' || mode === 'system') {
    return mode;
  }
  return 'system';
}

function applyResolvedTheme(mode: ThemeMode, resolved: ResolvedTheme): void {
  if (typeof document === 'undefined') return;
  const isDark = resolved === 'dark';
  const root = document.documentElement;
  root.dataset.themeMode = mode;
  root.classList.toggle('dark', isDark);
  root.style.colorScheme = resolved;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', isDark ? '#12131A' : '#F6F6F3');
  }
}

export function useTheme() {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => readInitialThemeModeFromDom());
  const [systemDark, setSystemDark] = useState<boolean>(() => getSystemIsDark());

  const resolvedTheme: ResolvedTheme =
    themeMode === 'dark' || (themeMode === 'system' && systemDark) ? 'dark' : 'light';

  useEffect(() => {
    let active = true;
    void storageService.loadTheme().then((savedMode) => {
      if (!active) return;
      setThemeModeState(savedMode);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (event: MediaQueryListEvent) => {
      setSystemDark(event.matches);
    };
    setSystemDark(media.matches);
    media.addEventListener('change', handleChange);
    return () => {
      media.removeEventListener('change', handleChange);
    };
  }, []);

  useEffect(() => {
    applyResolvedTheme(themeMode, resolvedTheme);
    void nativeService.syncStatusBar(resolvedTheme === 'dark');
  }, [themeMode, resolvedTheme]);

  const setThemeMode = useCallback(async (nextMode: ThemeMode) => {
    setThemeModeState(nextMode);
    await storageService.saveTheme(nextMode);
  }, []);

  return {
    themeMode,
    resolvedTheme,
    isDark: resolvedTheme === 'dark',
    setThemeMode,
  };
}
