import { Injectable } from '@nestjs/common';
import { AlertsRepository } from './alerts.repository.js';
import { AlertEntity } from './alert.entity.js';
import { AlertRule } from './alert-rule.js';
import { evaluateExpression } from './smart-alert.evaluation.js';
import { DeliveryService } from '../webhooks/delivery.service.js';
import type { DeliveryEntity } from '../webhooks/delivery.entity.js';
import { UserSettingsRepository } from '../settings/user-settings.repository.js';

export interface PriceTick {
  symbol: string;
  price: string;
}

@Injectable()
export class AlertEvaluationService {
  private readonly rule = new AlertRule();

  constructor(
    private readonly alerts: AlertsRepository,
    private readonly settings: UserSettingsRepository,
    private readonly deliveries: DeliveryService,
  ) {}

  crossed(
    alert: Pick<AlertEntity, 'direction' | 'threshold'>,
    price: string,
  ): boolean {
    return this.rule.crossed(alert, price);
  }

  private async decidedCrossed(alert: AlertEntity, price: string) {
    if (alert.expression === null) {
      return this.crossed(alert, price);
    }
    const decided = Boolean(evaluateExpression(alert, price, alert.threshold));
    await this.alerts.save(alert);
    return decided;
  }

  async evaluate(prices: PriceTick[]): Promise<DeliveryEntity[]> {
    const priceBySymbol = new Map(
      prices.map((tick) => [tick.symbol, tick.price]),
    );
    const records: DeliveryEntity[] = [];
    for (const alert of await this.alerts.findEnabled()) {
      const price = priceBySymbol.get(alert.symbol);
      if (price === undefined || !(await this.decidedCrossed(alert, price))) {
        continue;
      }
      await this.alerts.save({ id: alert.id, lastTriggeredAt: new Date() });
      const settings = await this.settings.findByUserId(alert.userId);
      if (
        settings === null ||
        !settings.webhook ||
        settings.webhookUrl === null
      ) {
        continue;
      }
      records.push(
        await this.deliveries.deliverTo(
          { alertId: alert.id, userId: alert.userId, url: settings.webhookUrl },
          {
            alert: {
              id: alert.id,
              symbol: alert.symbol,
              direction: alert.direction,
              threshold: alert.threshold,
              label: alert.label,
            },
            price,
          },
        ),
      );
    }
    return records;
  }
}
