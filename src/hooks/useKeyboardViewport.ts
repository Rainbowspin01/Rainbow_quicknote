import { useEffect } from 'react';

function isEditableElement(target: EventTarget | null): target is HTMLElement {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
}

/**
 * 前端软键盘视口兜底与聚焦自动滚动：
 * - 当原生 WebView 已通过 WindowInsets / adjustResize 缩小窗口时，visualViewport.height === window.innerHeight，
 *   此时 --keyboard-inset 为 0px（绝不双重抬高）。
 * - 若部分浏览器或 ROM 仅缩小 visualViewport，则自动同步 --app-viewport-height 与 --keyboard-inset，
 *   确保底部输入胶囊与全部底部抽屉弹窗始终稳贴软键盘上方。
 * - 当弹窗或多字段表单内的输入框获得焦点时，柔和滚动该输入框进入可视区，防止被输入法遮挡。
 */
export function useKeyboardViewport() {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    const root = document.documentElement;
    let scrollTimer: number | null = null;

    const scrollActiveInputIntoView = () => {
      const active = document.activeElement;
      if (!isEditableElement(active)) return;
      if (scrollTimer !== null) {
        window.clearTimeout(scrollTimer);
      }
      scrollTimer = window.setTimeout(() => {
        scrollTimer = null;
        if (document.activeElement === active) {
          active.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      }, 160);
    };

    const syncViewportMetrics = () => {
      const vv = window.visualViewport;
      if (!vv) return;

      const rawInset = Math.round(window.innerHeight - vv.height - vv.offsetTop);
      const keyboardInset = rawInset > 48 ? rawInset : 0;

      root.style.setProperty('--keyboard-inset', `${keyboardInset}px`);
      root.style.setProperty(
        '--app-viewport-height',
        keyboardInset > 0 ? `${Math.round(vv.height)}px` : '100dvh',
      );

      if (window.scrollY !== 0) {
        window.scrollTo(0, 0);
      }

      if (isEditableElement(document.activeElement)) {
        scrollActiveInputIntoView();
      }
    };

    const handleFocusIn = (event: FocusEvent) => {
      if (!isEditableElement(event.target)) return;
      scrollActiveInputIntoView();
    };

    const handleFocusOut = () => {
      window.setTimeout(() => {
        if (!isEditableElement(document.activeElement)) {
          syncViewportMetrics();
        }
      }, 120);
    };

    syncViewportMetrics();

    const vv = window.visualViewport;
    vv?.addEventListener('resize', syncViewportMetrics);
    vv?.addEventListener('scroll', syncViewportMetrics);
    window.addEventListener('resize', syncViewportMetrics);
    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);

    return () => {
      if (scrollTimer !== null) {
        window.clearTimeout(scrollTimer);
      }
      vv?.removeEventListener('resize', syncViewportMetrics);
      vv?.removeEventListener('scroll', syncViewportMetrics);
      window.removeEventListener('resize', syncViewportMetrics);
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
    };
  }, []);
}
