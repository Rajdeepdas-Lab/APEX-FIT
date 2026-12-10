import { Capacitor, registerPlugin } from '@capacitor/core';
import { Camera } from '@capacitor/camera';
import { LocalNotifications } from '@capacitor/local-notifications';
import { PermissionKey, PermissionStatusState } from '../types';
import {
  checkHealthConnectAvailability,
  requestHealthConnectPermissions,
} from './healthConnectService';

export interface PermissionDefinition {
  key: PermissionKey;
  title: string;
  reason: string;
  optional?: boolean;
  androidNote?: string;
}

export const PERMISSION_DEFINITIONS: PermissionDefinition[] = [
  {
    key: 'camera',
    title: 'Camera',
    reason: 'To scan your meals and estimate calories.',
  },
  {
    key: 'photos',
    title: 'Photos & Gallery',
    reason: 'To pick a food photo from your gallery.',
  },
  {
    key: 'notifications',
    title: 'Notifications',
    reason: 'To send your workout and water reminders.',
  },
  {
    key: 'exact_alarms',
    title: 'Exact Alarms (Android 12+)',
    reason: 'So reminders arrive on time.',
  },
  {
    key: 'activity',
    title: 'Physical Activity & Steps',
    reason: 'To count your daily steps.',
    optional: true,
  },
  {
    key: 'health_connect',
    title: 'Health Connect (Smartwatch)',
    reason: 'To sync your daily steps and sleep stages from your watch.',
    optional: true,
  },
];

// Never request location anywhere in the app.
const DEFERRED_KEY = 'apexfit_deferred_perms_v1';
const USER_ALLOWED_KEY = 'apexfit_user_allowed_perms_v1';
const DENIED_COUNT_KEY = 'apexfit_perm_denials_v1';

interface ActivityRecognitionPlugin {
  checkPermissions?: () => Promise<{ activityRecognition?: string }>;
  requestPermissions?: () => Promise<{ activityRecognition?: string }>;
  getTodaySteps?: () => Promise<{ steps: number }>;
}

const ActivityPlugin = registerPlugin<ActivityRecognitionPlugin>('StepCounter');

function readJsonSet(key: string): Set<PermissionKey> {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed as PermissionKey[]) : new Set();
  } catch {
    return new Set();
  }
}

function writeJsonSet(key: string, set: Set<PermissionKey>): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(Array.from(set)));
  } catch {
    // Ignore storage quota errors
  }
}

function readDenialCounts(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(DENIED_COUNT_KEY);
    return raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    return {};
  }
}

function incrementDenialCount(key: PermissionKey): number {
  const counts = readDenialCounts();
  counts[key] = (counts[key] || 0) + 1;
  try {
    window.localStorage.setItem(DENIED_COUNT_KEY, JSON.stringify(counts));
  } catch {
    // Ignore
  }
  return counts[key];
}

function clearDenialCount(key: PermissionKey): void {
  const counts = readDenialCounts();
  delete counts[key];
  try {
    window.localStorage.setItem(DENIED_COUNT_KEY, JSON.stringify(counts));
  } catch {
    // Ignore
  }
}

export function isPermissionDeferred(key: PermissionKey): boolean {
  return readJsonSet(DEFERRED_KEY).has(key);
}

export function markPermissionDeferred(key: PermissionKey): void {
  const set = readJsonSet(DEFERRED_KEY);
  set.add(key);
  writeJsonSet(DEFERRED_KEY, set);
}

export function clearPermissionDeferred(key: PermissionKey): void {
  const set = readJsonSet(DEFERRED_KEY);
  set.delete(key);
  writeJsonSet(DEFERRED_KEY, set);
}

function markWebAllowed(key: PermissionKey): void {
  const set = readJsonSet(USER_ALLOWED_KEY);
  set.add(key);
  writeJsonSet(USER_ALLOWED_KEY, set);
  clearPermissionDeferred(key);
  clearDenialCount(key);
}

function hasWebAllowed(key: PermissionKey): boolean {
  return readJsonSet(USER_ALLOWED_KEY).has(key);
}

function mapCapacitorState(
  state: string | undefined,
  key: PermissionKey
): PermissionStatusState {
  if (state === 'granted' || state === 'limited') return 'granted';
  if (state === 'denied') {
    const count = readDenialCounts()[key] || 0;
    return count >= 2 ? 'permanently_denied' : 'denied';
  }
  return 'prompt';
}

function isEmbeddedIframe(): boolean {
  try {
    return typeof window !== 'undefined' && window.self !== window.top;
  } catch {
    return true;
  }
}

async function requestBrowserNotificationPermission(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (typeof Notification === 'undefined' || typeof Notification.requestPermission !== 'function') {
    return 'unsupported';
  }
  try {
    return await new Promise<NotificationPermission>((resolve) => {
      let settled = false;
      const done = (perm: NotificationPermission) => {
        if (!settled) {
          settled = true;
          resolve(perm);
        }
      };
      const maybePromise = Notification.requestPermission(done);
      if (maybePromise && typeof maybePromise.then === 'function') {
        maybePromise.then(done).catch(() => done('denied'));
      }
      window.setTimeout(() => done(Notification.permission || 'denied'), 4000);
    });
  } catch {
    return 'denied';
  }
}

export function enableInAppNotificationsFallback(): void {
  markWebAllowed('notifications');
}

export async function checkSinglePermission(key: PermissionKey): Promise<PermissionStatusState> {
  const isNative = Capacitor.isNativePlatform();
  const platform = Capacitor.getPlatform();

  try {
    if (key === 'camera') {
      if (isNative) {
        const res = await Camera.checkPermissions();
        return mapCapacitorState(res.camera, key);
      }
      if (typeof navigator !== 'undefined' && 'permissions' in navigator) {
        try {
          const status = await navigator.permissions.query({
            name: 'camera' as PermissionName,
          });
          if (status.state === 'granted') return 'granted';
          if (status.state === 'denied' && !isEmbeddedIframe()) return 'permanently_denied';
        } catch {
          // Some browsers throw for camera permission query
        }
      }
      return hasWebAllowed(key) ? 'granted' : 'prompt';
    }

    if (key === 'photos') {
      if (isNative) {
        const res = await Camera.checkPermissions();
        return mapCapacitorState(res.photos, key);
      }
      return hasWebAllowed(key) ? 'granted' : 'prompt';
    }

    if (key === 'notifications') {
      if (isNative) {
        const res = await LocalNotifications.checkPermissions();
        return mapCapacitorState(res.display, key);
      }
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        return 'granted';
      }
      if (isEmbeddedIframe() || typeof Notification === 'undefined') {
        return hasWebAllowed(key) ? 'granted' : 'prompt';
      }
      if (Notification.permission === 'denied') {
        return hasWebAllowed(key) ? 'granted' : 'permanently_denied';
      }
      return 'prompt';
    }

    if (key === 'exact_alarms') {
      if (platform === 'android') {
        const res = await LocalNotifications.checkExactNotificationSetting();
        return mapCapacitorState(res.exact_alarm, key);
      }
      if (isNative) return 'granted';
      return hasWebAllowed(key) ? 'granted' : 'prompt';
    }

    if (key === 'activity') {
      if (isNative && Capacitor.isPluginAvailable('StepCounter')) {
        const res = await ActivityPlugin.checkPermissions?.();
        return mapCapacitorState(res?.activityRecognition, key);
      }
      return hasWebAllowed(key) ? 'granted' : 'prompt';
    }

    if (key === 'health_connect') {
      const hc = await checkHealthConnectAvailability();
      if (hc.available && hc.hasPermission) return 'granted';
      return hasWebAllowed(key) ? 'granted' : 'prompt';
    }
  } catch {
    return 'prompt';
  }

  return 'prompt';
}

export async function checkAllPermissions(): Promise<Record<PermissionKey, PermissionStatusState>> {
  const keys: PermissionKey[] = ['camera', 'photos', 'notifications', 'exact_alarms', 'activity', 'health_connect'];
  const results = await Promise.all(keys.map(async (k) => [k, await checkSinglePermission(k)] as const));
  return Object.fromEntries(results) as Record<PermissionKey, PermissionStatusState>;
}

export async function requestSinglePermission(key: PermissionKey): Promise<PermissionStatusState> {
  const isNative = Capacitor.isNativePlatform();
  const platform = Capacitor.getPlatform();

  try {
    if (key === 'camera') {
      if (isNative) {
        const res = await Camera.requestPermissions({ permissions: ['camera'] });
        if (res.camera === 'granted' || res.camera === 'limited') {
          clearPermissionDeferred(key);
          clearDenialCount(key);
          return 'granted';
        }
        const count = incrementDenialCount(key);
        return count >= 2 ? 'permanently_denied' : 'denied';
      }
      if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: true });
          stream.getTracks().forEach((track) => track.stop());
          markWebAllowed(key);
          return 'granted';
        } catch (err) {
          const name = err instanceof DOMException ? err.name : '';
          if ((name === 'NotAllowedError' || name === 'PermissionDeniedError') && !isEmbeddedIframe()) {
            incrementDenialCount(key);
            return 'permanently_denied';
          }
          // Device without webcam or iframe sandbox: allow photo picker fallback
          markWebAllowed(key);
          return 'granted';
        }
      }
      markWebAllowed(key);
      return 'granted';
    }

    if (key === 'photos') {
      if (isNative) {
        const res = await Camera.requestPermissions({ permissions: ['photos'] });
        if (res.photos === 'granted' || res.photos === 'limited') {
          clearPermissionDeferred(key);
          clearDenialCount(key);
          return 'granted';
        }
        const count = incrementDenialCount(key);
        return count >= 2 ? 'permanently_denied' : 'denied';
      }
      markWebAllowed(key);
      return 'granted';
    }

    if (key === 'notifications') {
      if (isNative) {
        const res = await LocalNotifications.requestPermissions();
        if (res.display === 'granted') {
          clearPermissionDeferred(key);
          clearDenialCount(key);
          return 'granted';
        }
        const count = incrementDenialCount(key);
        return count >= 2 ? 'permanently_denied' : 'denied';
      }

      const perm = await requestBrowserNotificationPermission();
      if (perm === 'granted') {
        markWebAllowed(key);
        return 'granted';
      }

      // Cross-origin preview iframes (like AI Studio preview) and WebViews without Notification API
      // auto-deny Notification.requestPermission() without prompting. Fall back cleanly to in-app reminders.
      if (perm === 'unsupported' || isEmbeddedIframe()) {
        markWebAllowed(key);
        return 'granted';
      }

      if (perm === 'denied') {
        incrementDenialCount(key);
        return 'permanently_denied';
      }
      return 'denied';
    }

    if (key === 'exact_alarms') {
      if (platform === 'android') {
        const res = await LocalNotifications.changeExactNotificationSetting();
        if (res.exact_alarm === 'granted') {
          clearPermissionDeferred(key);
          clearDenialCount(key);
          return 'granted';
        }
        const count = incrementDenialCount(key);
        return count >= 2 ? 'permanently_denied' : 'denied';
      }
      markWebAllowed(key);
      return 'granted';
    }

    if (key === 'activity') {
      if (isNative && Capacitor.isPluginAvailable('StepCounter')) {
        const res = await ActivityPlugin.requestPermissions?.();
        if (res?.activityRecognition === 'granted') {
          clearPermissionDeferred(key);
          clearDenialCount(key);
          return 'granted';
        }
        const count = incrementDenialCount(key);
        return count >= 2 ? 'permanently_denied' : 'denied';
      }
      // Browser optional step permission acknowledgement
      markWebAllowed(key);
      return 'granted';
    }

    if (key === 'health_connect') {
      if (Capacitor.getPlatform() === 'android' && Capacitor.isNativePlatform()) {
        const ok = await requestHealthConnectPermissions();
        if (ok) {
          clearPermissionDeferred(key);
          clearDenialCount(key);
          return 'granted';
        }
        const count = incrementDenialCount(key);
        return count >= 2 ? 'permanently_denied' : 'denied';
      }
      markWebAllowed(key);
      return 'granted';
    }
  } catch {
    return 'denied';
  }

  return 'denied';
}

export async function readNativeStepCount(): Promise<number | null> {
  if (!Capacitor.isNativePlatform() || !Capacitor.isPluginAvailable('StepCounter')) {
    return null;
  }
  try {
    const res = await ActivityPlugin.getTodaySteps?.();
    if (typeof res?.steps === 'number' && res.steps >= 0) {
      return Math.round(res.steps);
    }
    return null;
  } catch {
    return null;
  }
}

export async function openSystemAppSettings(key?: PermissionKey): Promise<{
  openedNatively: boolean;
  instructions: string;
}> {
  const platform = Capacitor.getPlatform();
  if (platform === 'android') {
    if (key === 'exact_alarms') {
      try {
        await LocalNotifications.changeExactNotificationSetting();
        return {
          openedNatively: true,
          instructions: 'Exact alarms settings opened.',
        };
      } catch {
        // Fallback below
      }
    }
    try {
      const nativeSettings = (Capacitor as unknown as {
        Plugins?: { NativeSettings?: { openAndroid?: (opts: { option: string }) => Promise<void> } };
      }).Plugins?.NativeSettings;
      if (nativeSettings?.openAndroid) {
        await nativeSettings.openAndroid({ option: 'application_details' });
        return {
          openedNatively: true,
          instructions: 'Android App Settings opened.',
        };
      }
    } catch {
      // Fallback below
    }
  }

  return {
    openedNatively: false,
    instructions:
      platform === 'web'
        ? 'Open your browser Site Settings (click the lock/tune icon beside the address bar) to allow this permission, then tap Refresh status.'
        : 'Open Android Settings → Apps → APEX FIT → Permissions, enable the permission, and return here.',
  };
}
