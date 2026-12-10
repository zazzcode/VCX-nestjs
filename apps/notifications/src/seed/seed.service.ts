import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { labStart, labUsers } from '@vcx/lab-data';
import { AlertsRepository } from '../alerts/alerts.repository.js';
import { AnnouncementsRepository } from '../announcements/announcements.repository.js';
import { DeliveriesRepository } from '../webhooks/deliveries.repository.js';
import { UserSettingsRepository } from '../settings/user-settings.repository.js';

const SEEDED_ALERTS = [
  {
    userId: 'u-alice',
    symbol: 'BTC-USD',
    direction: 'ABOVE',
    threshold: '70000.00',
    label: 'Take profit',
  },
  {
    userId: 'u-bob',
    symbol: 'ETH-USD',
    direction: 'BELOW',
    threshold: '3000.00',
    label: 'Buy the dip',
  },
  {
    userId: 'u-carol',
    symbol: 'SOL-USD',
    direction: 'ABOVE',
    threshold: '160.00',
    label: 'Momentum',
  },
  {
    userId: 'u-dave',
    symbol: 'XRP-USD',
    direction: 'BELOW',
    threshold: '0.45',
    label: 'Exit',
  },
  {
    userId: 'u-erin',
    symbol: 'DOGE-USD',
    direction: 'ABOVE',
    threshold: '0.15',
    label: 'Moon',
  },
] as const;

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly announcements: AnnouncementsRepository,
    private readonly alerts: AlertsRepository,
    private readonly deliveries: DeliveriesRepository,
    private readonly settings: UserSettingsRepository,
  ) {}

  async load(): Promise<void> {
    await this.dataSource.synchronize();
    await Promise.all([
      this.announcements.clear(),
      this.alerts.clear(),
      this.deliveries.clear(),
      this.settings.clear(),
    ]);

    await this.dataSource
      .query('DELETE FROM sqlite_sequence')
      .catch(() => undefined);
    await this.announcements.insert([
      {
        id: 1,
        title: 'Welcome to VCX',
        body: 'This is a sample exchange. Every account and every coin on it is invented.',
        authorId: 'u-admin',
        createdAt: labStart,
        sentAt: null,
      },
    ]);
    await this.alerts.insert(
      SEEDED_ALERTS.map((alert) => ({ ...alert, createdAt: labStart })),
    );

    await this.settings.insert(
      labUsers
        .filter((user) => user.startingUsdCents !== null)
        .map((user) => ({
          userId: user.id,
          webhookUrl: `http://127.0.0.1:4010/webhook/${user.id.replace('u-', '')}`,
          email: true,
          sms: true,
          webhook: true,
        })),
    );
  }

  async onApplicationBootstrap(): Promise<void> {
    await this.load();
  }
}
