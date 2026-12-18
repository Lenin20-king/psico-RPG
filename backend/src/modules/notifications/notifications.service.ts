import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import * as webpush from 'web-push';
import { PushSubscriptionEntity } from '../../entities/push-subscription.entity';
import { AuthService } from '../auth/auth.service';

@Injectable()
export class NotificationsService implements OnModuleInit {
  private readonly logger = new Logger(NotificationsService.name);
  private vapidPublicKey = '';
  private vapidPrivateKey = '';

  constructor(
    @InjectRepository(PushSubscriptionEntity)
    private readonly subsRepo: Repository<PushSubscriptionEntity>,
    private readonly authService: AuthService,
  ) {}

  onModuleInit() {
    let pub = (process.env.VAPID_PUBLIC_KEY || '').trim();
    let priv = (process.env.VAPID_PRIVATE_KEY || '').trim();
    if (!pub || !priv) {
      const keys = webpush.generateVAPIDKeys();
      pub = keys.publicKey;
      priv = keys.privateKey;
      this.logger.log('Llaves VAPID generadas en memoria para pruebas locales.');
    }
    this.vapidPublicKey = pub;
    this.vapidPrivateKey = priv;
    webpush.setVapidDetails(
      process.env.VAPID_SUBJECT || 'mailto:routine-rpg@devlab.local',
      this.vapidPublicKey,
      this.vapidPrivateKey,
    );
  }

  getVapidPublicKey() {
    return { publicKey: this.vapidPublicKey };
  }

  async subscribe(userId: string, sub: { endpoint: string; keys: { p256dh: string; auth: string } }) {
    const existing = await this.subsRepo.findOne({ where: { endpoint: sub.endpoint } });
    if (existing) {
      existing.userId = userId;
      existing.p256dh = sub.keys.p256dh;
      existing.auth = sub.keys.auth;
      return this.subsRepo.save(existing);
    }
    return this.subsRepo.save(
      this.subsRepo.create({
        userId,
        endpoint: sub.endpoint,
        p256dh: sub.keys.p256dh,
        auth: sub.keys.auth,
      }),
    );
  }

  async notifyByScope(opts: {
    scope: 'PATIENT' | 'PSYCHOLOGIST' | 'BOTH';
    patientUserId: string;
    title: string;
    body: string;
    url?: string;
  }) {
    const targetIds: string[] = [];
    if (opts.scope === 'PATIENT' || opts.scope === 'BOTH') {
      targetIds.push(opts.patientUserId);
    }
    if (opts.scope === 'PSYCHOLOGIST' || opts.scope === 'BOTH') {
      const psyIds = await this.authService.getPsychologistUserIds();
      targetIds.push(...psyIds);
    }
    return this.sendToUsers(Array.from(new Set(targetIds)), {
      title: opts.title,
      body: opts.body,
      url: opts.url || '/',
    });
  }

  async sendTestToUser(userId: string, roleLabel: string) {
    const res = await this.sendToUsers([userId], {
      title: `🔔 Notificación de prueba (${roleLabel})`,
      body: 'Las notificaciones PWA están funcionando correctamente para tu cuenta.',
      url: '/',
    });
    return {
      ...res,
      title: `🔔 Notificación de prueba (${roleLabel})`,
      body: 'Las notificaciones PWA están funcionando correctamente para tu cuenta.',
    };
  }

  private async sendToUsers(userIds: string[], payload: { title: string; body: string; url: string }) {
    if (userIds.length === 0) return { sent: 0, totalSubscriptions: 0 };
    const subs = await this.subsRepo.find({ where: { userId: In(userIds) } });
    let sent = 0;
    const jsonPayload = JSON.stringify(payload);

    for (const sub of subs) {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          jsonPayload,
        );
        sent += 1;
      } catch (err: any) {
        if (err?.statusCode === 410 || err?.statusCode === 404) {
          await this.subsRepo.remove(sub);
        }
      }
    }
    return { sent, totalSubscriptions: subs.length };
  }
}
