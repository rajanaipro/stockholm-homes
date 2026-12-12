import { describe, expect, it } from 'vitest';
import {
  COMPACT_MODEL_PROFILE,
  detectDeviceModelProfile,
  STANDARD_MODEL_PROFILE,
} from '../llmDevice';

describe('detectDeviceModelProfile', () => {
  it('selects Compact AI (~200 MB) for iPad Mini / iPad Pro Chrome', () => {
    const profile = detectDeviceModelProfile({
      userAgent:
        'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/125.0.0.0 Mobile/15E148 Safari/604.1',
      maxTouchPoints: 5,
      gpu: {},
    });
    expect(profile.tier).toBe('compact');
    expect(profile.modelId).toBe(COMPACT_MODEL_PROFILE.modelId);
    expect(profile.sizeLabel).toBe('~200 MB');
  });

  it('selects Compact AI for iPadOS desktop-mode UA (Macintosh + touch points)', () => {
    const profile = detectDeviceModelProfile({
      userAgent:
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15',
      platform: 'MacIntel',
      maxTouchPoints: 5,
      gpu: {},
    });
    expect(profile.tier).toBe('compact');
    expect(profile.modelId).toBe(COMPACT_MODEL_PROFILE.modelId);
  });

  it('selects Standard AI (~380 MB) for MacBook / MacBook Air Chrome with WebGPU', () => {
    const profile = detectDeviceModelProfile({
      userAgent:
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      platform: 'MacIntel',
      maxTouchPoints: 0,
      deviceMemory: 8,
      gpu: {},
    });
    expect(profile.tier).toBe('standard');
    expect(profile.modelId).toBe(STANDARD_MODEL_PROFILE.modelId);
    expect(profile.sizeLabel).toBe('~380 MB');
    expect(profile.preferWebGpu).toBe(true);
  });

  it('falls back to Compact AI when WebGPU is unavailable', () => {
    const profile = detectDeviceModelProfile({
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/126.0.0.0',
      maxTouchPoints: 0,
      deviceMemory: 8,
      gpu: undefined,
    });
    expect(profile.tier).toBe('compact');
  });
});
