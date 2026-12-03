/**
 * Send a real-time notification via the notification service.
 * Can be called from any API route to trigger WebSocket notifications.
 */

const NOTIFICATION_SERVICE_URL = process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3003';

interface NotifyOptions {
  type: string;
  title: string;
  message: string;
  link?: string;
  adminId?: string;
}

export async function sendNotification(options: NotifyOptions): Promise<boolean> {
  try {
    const res = await fetch(`${NOTIFICATION_SERVICE_URL}/api/notify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: options.type,
        title: options.title,
        message: options.message,
        link: options.link || null,
        adminId: options.adminId || null,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      return data.success === true;
    }
    console.warn('[Notify] Failed to send notification:', res.status);
    return false;
  } catch (error) {
    // Notification service may not be running - don't throw, just warn
    console.warn('[Notify] Notification service unavailable:', error);
    return false;
  }
}
