import { useEffect, useRef } from 'react';
import { nativeService } from '../services/native';

interface UseBackButtonOptions {
  hasOpenPopover: boolean;
  onClosePopover: () => void;
  hasOpenModal: boolean;
  onCloseModal: () => void;
  isSearchOpen: boolean;
  onCloseSearch: () => void;
  onShowExitHint: () => void;
}

/**
 * Android 返回键分层接管：
 * 1. 关闭当前浮层/弹窗
 * 2. 收起搜索栏
 * 3. 默认首页 2 秒内再按一次退出应用
 */
export function useBackButton({
  hasOpenPopover,
  onClosePopover,
  hasOpenModal,
  onCloseModal,
  isSearchOpen,
  onCloseSearch,
  onShowExitHint,
}: UseBackButtonOptions) {
  const lastBackPressRef = useRef<number>(0);

  const latestRef = useRef({
    hasOpenPopover,
    onClosePopover,
    hasOpenModal,
    onCloseModal,
    isSearchOpen,
    onCloseSearch,
    onShowExitHint,
  });

  latestRef.current = {
    hasOpenPopover,
    onClosePopover,
    hasOpenModal,
    onCloseModal,
    isSearchOpen,
    onCloseSearch,
    onShowExitHint,
  };

  useEffect(() => {
    let cleanup: (() => void) | undefined;

    const handleBack = () => {
      const state = latestRef.current;
      if (state.hasOpenPopover) {
        state.onClosePopover();
        return;
      }
      if (state.hasOpenModal) {
        state.onCloseModal();
        return;
      }
      if (state.isSearchOpen) {
        state.onCloseSearch();
        return;
      }

      const now = Date.now();
      if (now - lastBackPressRef.current <= 2000) {
        void nativeService.exitApp();
      } else {
        lastBackPressRef.current = now;
        state.onShowExitHint();
      }
    };

    void nativeService.registerBackButtonListener(handleBack).then((unsub) => {
      cleanup = unsub;
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const state = latestRef.current;
      if (state.hasOpenPopover) {
        state.onClosePopover();
      } else if (state.hasOpenModal) {
        state.onCloseModal();
      } else if (state.isSearchOpen) {
        state.onCloseSearch();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      cleanup?.();
    };
  }, []);
}
