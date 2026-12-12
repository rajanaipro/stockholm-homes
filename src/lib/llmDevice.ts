import type { DeviceModelProfile } from '../types';

export interface NavigatorProbe {
  userAgent?: string;
  platform?: string;
  maxTouchPoints?: number;
  deviceMemory?: number;
  gpu?: unknown;
}

export const COMPACT_MODEL_PROFILE: DeviceModelProfile = {
  tier: 'compact',
  modelId: 'onnx-community/SmolLM2-360M-Instruct',
  label: 'Compact AI (iPad / Low-RAM)',
  sizeLabel: '~200 MB',
  dtype: 'q4',
  preferWebGpu: false,
};

export const STANDARD_MODEL_PROFILE: DeviceModelProfile = {
  tier: 'standard',
  modelId: 'onnx-community/Qwen2.5-0.5B-Instruct',
  label: 'Standard AI (MacBook / WebGPU)',
  sizeLabel: '~380 MB',
  dtype: 'q4',
  preferWebGpu: true,
};

export function detectDeviceModelProfile(probe?: NavigatorProbe): DeviceModelProfile {
  const nav: NavigatorProbe =
    probe ??
    (typeof navigator !== 'undefined'
      ? (navigator as unknown as NavigatorProbe)
      : {});

  const ua = nav.userAgent ?? '';
  const platform = nav.platform ?? '';
  const touchPoints = nav.maxTouchPoints ?? 0;
  const hasWebGpu = Boolean(nav.gpu);
  const lowMemory = typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4;

  // iPadOS Chrome reports either "iPad" or "Macintosh" with maxTouchPoints > 1
  const isIpad =
    /iPad/i.test(ua) ||
    (/Macintosh/i.test(ua) && touchPoints > 1) ||
    (/MacIntel/i.test(platform) && touchPoints > 1);

  const isMobileOrTablet = isIpad || /iPhone|Android|Mobile|Tablet/i.test(ua);

  if (isIpad || isMobileOrTablet || lowMemory || !hasWebGpu) {
    return {
      ...COMPACT_MODEL_PROFILE,
      preferWebGpu: hasWebGpu && !isIpad,
    };
  }

  return { ...STANDARD_MODEL_PROFILE };
}
