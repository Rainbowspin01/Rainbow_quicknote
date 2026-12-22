import { describe, expect, it } from 'vitest';
import { isNativePlatform, nativeService } from '../src/services/native';

describe('nativeService web fallbacks', () => {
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
});
