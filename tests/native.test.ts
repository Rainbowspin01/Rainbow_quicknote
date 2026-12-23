import { afterEach, describe, expect, it, vi } from 'vitest';
import { isNativePlatform, nativeService } from '../src/services/native';

describe('nativeService web fallbacks', () => {
  afterEach(() => {
    nativeService.setHapticsEnabled(true);
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('detects non-native environment in Vitest/Web', () => {
    expect(isNativePlatform()).toBe(false);
  });

  it('runs no-op native methods safely without throwing on Web', async () => {
    await expect(nativeService.triggerHaptic()).resolves.toBeUndefined();
    await expect(nativeService.syncStatusBar(false)).resolves.toBeUndefined();
    await expect(nativeService.syncStatusBar(true)).resolves.toBeUndefined();
    await expect(nativeService.initStatusBar(true)).resolves.toBeUndefined();
    await expect(nativeService.exitApp()).resolves.toBeUndefined();

    const unsubscribe = await nativeService.registerBackButtonListener(() => {});
    expect(typeof unsubscribe).toBe('function');
    unsubscribe();
  });

  it('respects global hapticsEnabled toggle before triggering vibration', async () => {
    const vibrateMock = vi.fn();
    vi.stubGlobal('navigator', { vibrate: vibrateMock });

    nativeService.setHapticsEnabled(false);
    expect(nativeService.isHapticsEnabled()).toBe(false);
    await nativeService.triggerHaptic();
    expect(vibrateMock).not.toHaveBeenCalled();

    nativeService.setHapticsEnabled(true);
    expect(nativeService.isHapticsEnabled()).toBe(true);
    await nativeService.triggerHaptic();
    expect(vibrateMock).toHaveBeenCalledWith(10);

    vibrateMock.mockClear();
    await nativeService.triggerHaptic(false);
    expect(vibrateMock).not.toHaveBeenCalled();

    nativeService.setHapticsEnabled(false);
    await nativeService.triggerHaptic(true);
    expect(vibrateMock).toHaveBeenCalledWith(10);
  });
});
