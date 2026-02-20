import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';

import { NotificationsService } from './notifications.service';
import { NotificationType } from '@shared/enums';

/**
 * WebSocket Gateway for Real-time Notifications
 * Handles client connections and broadcasts
 */
@WebSocketGateway({
  namespace: '/notifications',
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    credentials: true,
  },
})
export class NotificationsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(NotificationsGateway.name);
  private readonly connectedUsers: Map<string, Set<string>> = new Map(); // userId -> socketIds

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly notificationsService: NotificationsService,
  ) {}

  /**
   * Handle new connection
   */
  async handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth.token || client.handshake.headers.authorization?.split(' ')[1];

      if (!token) {
        this.logger.warn(`Connection rejected: No token provided`);
        client.disconnect();
        return;
      }

      const payload = this.jwtService.verify(token, {
        secret: this.configService.get<string>('jwt.secret'),
      });

      const userId = payload.sub;

      // Store connection
      client.data.userId = userId;

      if (!this.connectedUsers.has(userId)) {
        this.connectedUsers.set(userId, new Set());
      }
      this.connectedUsers.get(userId)!.add(client.id);

      // Join user-specific room
      client.join(`user:${userId}`);

      this.logger.log(`Client connected: ${client.id} (User: ${userId})`);

      // Send unread count on connect
      const unreadCount = await this.notificationsService.getUnreadCount(userId);
      client.emit('unread_count', { count: unreadCount });
    } catch (error) {
      this.logger.warn(`Connection rejected: Invalid token - ${error.message}`);
      client.disconnect();
    }
  }

  /**
   * Handle disconnection
   */
  handleDisconnect(client: Socket) {
    const userId = client.data.userId;
    
    if (userId && this.connectedUsers.has(userId)) {
      this.connectedUsers.get(userId)!.delete(client.id);
      
      if (this.connectedUsers.get(userId)!.size === 0) {
        this.connectedUsers.delete(userId);
      }
    }

    this.logger.log(`Client disconnected: ${client.id}`);
  }

  /**
   * Mark notification as read (from client)
   */
  @SubscribeMessage('mark_read')
  async handleMarkRead(client: Socket, payload: { id: string }) {
    const userId = client.data.userId;
    await this.notificationsService.markAsRead(payload.id, userId);
    
    const unreadCount = await this.notificationsService.getUnreadCount(userId);
    client.emit('unread_count', { count: unreadCount });
  }

  /**
   * Mark all as read (from client)
   */
  @SubscribeMessage('mark_all_read')
  async handleMarkAllRead(client: Socket) {
    const userId = client.data.userId;
    await this.notificationsService.markAllAsRead(userId);
    client.emit('unread_count', { count: 0 });
  }

  // ==================== Server-side Methods ====================

  /**
   * Send notification to specific user
   */
  async sendToUser(
    userId: string,
    notification: {
      type: NotificationType;
      title: string;
      message: string;
      actionUrl?: string;
    },
  ) {
    // Save to database
    const saved = await this.notificationsService.create({
      userId,
      ...notification,
    });

    // Broadcast to user's sockets
    this.server.to(`user:${userId}`).emit('notification', saved);

    // Update unread count
    const unreadCount = await this.notificationsService.getUnreadCount(userId);
    this.server.to(`user:${userId}`).emit('unread_count', { count: unreadCount });

    return saved;
  }

  /**
   * Send notification to multiple users
   */
  async sendToUsers(
    userIds: string[],
    notification: {
      type: NotificationType;
      title: string;
      message: string;
      actionUrl?: string;
    },
  ) {
    const notifications = await this.notificationsService.createForUsers(
      userIds,
      notification,
    );

    // Broadcast to each user
    for (const userId of userIds) {
      const userNotification = notifications.find((n) => n.userId === userId);
      if (userNotification) {
        this.server.to(`user:${userId}`).emit('notification', userNotification);
        
        const unreadCount = await this.notificationsService.getUnreadCount(userId);
        this.server.to(`user:${userId}`).emit('unread_count', { count: unreadCount });
      }
    }

    return notifications;
  }

  /**
   * Broadcast to all connected users
   */
  async broadcast(notification: {
    type: NotificationType;
    title: string;
    message: string;
    actionUrl?: string;
  }) {
    const userIds = Array.from(this.connectedUsers.keys());
    return this.sendToUsers(userIds, notification);
  }

  /**
   * Check if user is connected
   */
  isUserConnected(userId: string): boolean {
    return this.connectedUsers.has(userId) && (this.connectedUsers.get(userId)?.size ?? 0) > 0;
  }

  /**
   * Get connected user count
   */
  getConnectedUserCount(): number {
    return this.connectedUsers.size;
  }
}
