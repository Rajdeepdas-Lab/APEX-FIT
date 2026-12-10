import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import {
  LocalNotifications,
  type LocalNotificationSchema,
  type Weekday,
} from '@capacitor/local-notifications';
import { AppTab, ReminderSettings, UserProfileAnswers } from '../types';
import { checkSinglePermission } from './permissionsService';

const CHANNEL_ID = 'apexfit_reminders';
const WEB_TIMER_IDS: number[] = [];

function preferredTimeToHHmm(pref: UserProfileAnswers['preferredWorkoutTime']): string {
  if (pref === 'morning') return '07:00';
  if (pref === 'afternoon') return '16:00';
  return '18:30';
}

function defaultWorkoutDays(daysPerWeek: number): number[] {
  switch (Math.max(1, Math.min(7, daysPerWeek))) {
    case 1:
      return [1];
    case 2:
      return [1, 4];
    case 3:
      return [1, 3, 5];
    case 4:
      return [1, 2, 4, 5];
    case 5:
      return [1, 2, 3, 4, 5];
    case 6:
      return [1, 2, 3, 4, 5, 6];
    default:
      return [0, 1, 2, 3, 4, 5, 6];
  }
}

export function getDefaultReminderSettings(profile: UserProfileAnswers): ReminderSettings {
  return {
    workout: {
      enabled: true,
      days: defaultWorkoutDays(profile.workoutDaysPerWeek),
      time: preferredTimeToHHmm(profile.preferredWorkoutTime),
    },
    water: {
      enabled: true,
      intervalHours: 2,
      startTime: '08:00',
      endTime: '21:00',
    },
    meals: {
      enabled: true,
      breakfastTime: '08:30',
      lunchTime: '13:00',
      dinnerTime: '20:30',
    },
    weight: {
      enabled: true,
      weekday: 0, // Sunday
      time: '07:30',
    },
    smsEnabled: false,
  };
}

function parseTime(hhmm: string, fallbackHour = 8, fallbackMinute = 0): { hour: number; minute: number } {
  const parts = hhmm.split(':');
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  return {
    hour: Number.isFinite(h) && h >= 0 && h <= 23 ? h : fallbackHour,
    minute: Number.isFinite(m) && m >= 0 && m <= 59 ? m : fallbackMinute,
  };
}

function buildWaterHours(startTime: string, endTime: string, intervalHours: 1 | 2 | 3): number[] {
  const start = parseTime(startTime, 8, 0).hour;
  const end = parseTime(endTime, 21, 0).hour;
  const safeEnd = end >= start ? end : 21;
  const hours: number[] = [];
  for (let h = start; h <= safeEnd; h += intervalHours) {
    hours.push(h);
  }
  return hours.slice(0, 16);
}

function clearWebTimers(): void {
  while (WEB_TIMER_IDS.length > 0) {
    const id = WEB_TIMER_IDS.pop();
    if (id !== undefined) window.clearTimeout(id);
  }
}

export interface InAppReminderAlert {
  title: string;
  body: string;
  targetTab: AppTab;
}

export const IN_APP_REMINDER_EVENT = 'apexfit:inapp-reminder';

function scheduleWebFallbackNotifications(items: LocalNotificationSchema[]): void {
  clearWebTimers();
  const canUseWebNotif =
    typeof Notification !== 'undefined' && Notification.permission === 'granted';

  const now = new Date();
  for (const item of items) {
    const on = item.schedule?.on;
    if (!on || typeof on.hour !== 'number' || typeof on.minute !== 'number') continue;
    const target = new Date(now);
    target.setHours(on.hour, on.minute, 0, 0);

    if (typeof on.weekday === 'number') {
      const targetJsDay = on.weekday - 1;
      let diffDays = (targetJsDay - now.getDay() + 7) % 7;
      if (diffDays === 0 && target.getTime() <= now.getTime()) {
        diffDays = 7;
      }
      target.setDate(target.getDate() + diffDays);
    } else if (target.getTime() <= now.getTime()) {
      target.setDate(target.getDate() + 1);
    }

    const delayMs = target.getTime() - now.getTime();
    // Browser setTimeout overflows above ~24.8 days; schedule anything within next 7 days
    if (delayMs > 0 && delayMs <= 7 * 24 * 60 * 60 * 1000) {
      const timerId = window.setTimeout(() => {
        if (canUseWebNotif) {
          try {
            new Notification(item.title, {
              body: item.body,
              icon: '/pwa-192x192.png',
            });
          } catch {
            // Fall through to in-app alert
          }
        }
        const targetTab = (item.extra?.targetTab as AppTab) || 'home';
        window.dispatchEvent(
          new CustomEvent<InAppReminderAlert>(IN_APP_REMINDER_EVENT, {
            detail: { title: item.title, body: item.body, targetTab },
          })
        );
      }, delayMs);
      WEB_TIMER_IDS.push(timerId);
    }
  }
}

export async function rescheduleAllReminders(settings: ReminderSettings): Promise<{
  scheduledCount: number;
  permissionMissing: boolean;
}> {
  const isNative = Capacitor.isNativePlatform();

  if (isNative) {
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') {
      return { scheduledCount: 0, permissionMissing: true };
    }
    if (Capacitor.getPlatform() === 'android') {
      try {
        await LocalNotifications.createChannel({
          id: CHANNEL_ID,
          name: 'APEX FIT Reminders',
          description: 'Workout, water, meal, and weigh-in reminders',
          importance: 4,
          vibration: true,
        });
      } catch {
        // Ignore channel errors on older versions
      }
    }
  } else {
    const webStatus = await checkSinglePermission('notifications');
    if (webStatus !== 'granted') {
      clearWebTimers();
      return { scheduledCount: 0, permissionMissing: true };
    }
  }

  const notifications: LocalNotificationSchema[] = [];

  // 1. Workout reminders (1000 - 1006)
  if (settings.workout.enabled && settings.workout.days.length > 0) {
    const { hour, minute } = parseTime(settings.workout.time, 7, 0);
    for (const day of settings.workout.days) {
      notifications.push({
        id: 1000 + day,
        title: 'APEX FIT · Workout',
        body: "Time to move! Today's workout is ready.",
        channelId: CHANNEL_ID,
        schedule: {
          on: {
            weekday: (day + 1) as Weekday,
            hour,
            minute,
          },
          allowWhileIdle: true,
        },
        extra: { targetTab: 'workout' as AppTab },
      });
    }
  }

  // 2. Water reminders (2000 - 2015)
  if (settings.water.enabled) {
    const startMinute = parseTime(settings.water.startTime, 8, 0).minute;
    const hours = buildWaterHours(
      settings.water.startTime,
      settings.water.endTime,
      settings.water.intervalHours
    );
    hours.forEach((hour, idx) => {
      notifications.push({
        id: 2000 + idx,
        title: 'APEX FIT · Hydration',
        body: 'Drink a glass of water to stay on track today.',
        channelId: CHANNEL_ID,
        schedule: {
          on: {
            hour,
            minute: startMinute,
          },
          allowWhileIdle: true,
        },
        extra: { targetTab: 'home' as AppTab },
      });
    });
  }

  // 3. Meal log reminders (3001 - 3003)
  if (settings.meals.enabled) {
    const breakfast = parseTime(settings.meals.breakfastTime, 8, 30);
    const lunch = parseTime(settings.meals.lunchTime, 13, 0);
    const dinner = parseTime(settings.meals.dinnerTime, 20, 30);

    notifications.push(
      {
        id: 3001,
        title: 'APEX FIT · Breakfast',
        body: 'Morning fuel! Remember to log your breakfast.',
        channelId: CHANNEL_ID,
        schedule: { on: { hour: breakfast.hour, minute: breakfast.minute }, allowWhileIdle: true },
        extra: { targetTab: 'food' as AppTab },
      },
      {
        id: 3002,
        title: 'APEX FIT · Lunch',
        body: 'Lunch time! Log your meal to stay near your calorie target.',
        channelId: CHANNEL_ID,
        schedule: { on: { hour: lunch.hour, minute: lunch.minute }, allowWhileIdle: true },
        extra: { targetTab: 'food' as AppTab },
      },
      {
        id: 3003,
        title: 'APEX FIT · Dinner',
        body: 'Evening check-in: log your dinner in APEX FIT.',
        channelId: CHANNEL_ID,
        schedule: { on: { hour: dinner.hour, minute: dinner.minute }, allowWhileIdle: true },
        extra: { targetTab: 'food' as AppTab },
      }
    );
  }

  // 4. Weekly weight check-in (4001)
  if (settings.weight.enabled) {
    const { hour, minute } = parseTime(settings.weight.time, 7, 30);
    notifications.push({
      id: 4001,
      title: 'APEX FIT · Weight Check-in',
      body: "Weekly weigh-in day! Log today's weight in APEX FIT.",
      channelId: CHANNEL_ID,
      schedule: {
        on: {
          weekday: (settings.weight.weekday + 1) as Weekday,
          hour,
          minute,
        },
        allowWhileIdle: true,
      },
      extra: { targetTab: 'home' as AppTab },
    });
  }

  if (isNative) {
    try {
      const pending = await LocalNotifications.getPending();
      if (pending.notifications.length > 0) {
        await LocalNotifications.cancel({
          notifications: pending.notifications.map((n) => ({ id: n.id })),
        });
      }
      if (notifications.length > 0) {
        await LocalNotifications.schedule({ notifications });
      }
    } catch {
      // Ignore scheduling failures gracefully
    }
  } else {
    scheduleWebFallbackNotifications(notifications);
  }

  return { scheduledCount: notifications.length, permissionMissing: false };
}

export async function registerNotificationTapListener(
  onNavigateTab: (tab: AppTab) => void
): Promise<(() => void) | null> {
  if (!Capacitor.isNativePlatform()) return null;
  let handle: PluginListenerHandle | null = null;
  try {
    handle = await LocalNotifications.addListener('localNotificationActionPerformed', (event) => {
      const target = event.notification?.extra?.targetTab as AppTab | undefined;
      if (target) {
        onNavigateTab(target);
      }
    });
  } catch {
    return null;
  }
  return () => {
    handle?.remove();
  };
}
