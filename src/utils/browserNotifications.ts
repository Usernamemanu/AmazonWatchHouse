/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Job } from '../types/job';

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!('Notification' in window)) {
    console.warn('This browser does not support desktop notifications');
    return 'denied';
  }

  if (Notification.permission === 'granted') {
    return 'granted';
  }

  try {
    const permission = await Notification.requestPermission();
    return permission;
  } catch (err) {
    console.error('Failed to request notification permission', err);
    return 'denied';
  }
}

export function showBrowserNotification(job: Job): void {
  if (!('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  try {
    const title = `🚨 New Amazon Job: ${job.warehouseCode ? `[${job.warehouseCode}] ` : ''}${job.title}`;
    const options: NotificationOptions = {
      body: `${job.location} • ${job.pay} • ${job.shiftType.toUpperCase()}\nTap to view details and apply.`,
      icon: '/icon-192.svg',
      badge: '/icon-192.svg',
      tag: `job-${job.id}`,
    };

    const notification = new Notification(title, options);
    notification.onclick = () => {
      window.focus();
      if (job.url) {
        window.open(job.url, '_blank');
      }
      notification.close();
    };
  } catch (err) {
    console.warn('Could not display push notification', err);
  }
}
