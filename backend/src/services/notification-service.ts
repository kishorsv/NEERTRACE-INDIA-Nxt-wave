import { WebSocket } from 'ws';
import { Notification, UserRole } from '@neertrace/shared';
import { getDatabase } from '../storage';
import { v4 as uuidv4 } from 'uuid';

export class NotificationService {
  private wsClients: Set<WebSocket> = new Set();

  public registerClient(ws: WebSocket): void {
    this.wsClients.add(ws);
    ws.on('close', () => {
      this.wsClients.delete(ws);
    });
  }

  public async sendNotification(params: {
    userId: string;
    role?: UserRole;
    title: string;
    message: string;
    type: 'INFO' | 'WARNING' | 'ALERT' | 'ASSIGNMENT' | 'RESTORATION';
    linkUrl?: string;
  }): Promise<Notification> {
    const db = await getDatabase();
    const notif: Notification = {
      id: `notif-${uuidv4().slice(0, 8)}`,
      userId: params.userId,
      role: params.role,
      title: params.title,
      message: params.message,
      type: params.type,
      linkUrl: params.linkUrl,
      isRead: false,
      createdAt: new Date().toISOString()
    };

    await db.saveNotification(notif);
    this.broadcast({
      type: 'NOTIFICATION',
      payload: notif
    });

    return notif;
  }

  public broadcast(event: { type: string; payload: any }): void {
    const payloadStr = JSON.stringify(event);
    for (const client of this.wsClients) {
      if (client.readyState === WebSocket.OPEN) {
        try {
          client.send(payloadStr);
        } catch (err) {
          console.warn('[NotificationService] Failed to send WS message to client:', err);
        }
      }
    }
  }
}

export const notificationService = new NotificationService();
