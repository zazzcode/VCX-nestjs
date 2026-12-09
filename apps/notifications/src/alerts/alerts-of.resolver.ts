import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import { Alert } from './alert.model.js';
import { AlertsService } from './alerts.service.js';

@Resolver()
export class AlertsOfResolver {
  constructor(private readonly alerts: AlertsService) {}

  @Query(() => [Alert], { name: 'alertsOf' })
  list(@Args('userId', { type: () => ID }) userId: string): Promise<Alert[]> {
    return this.alerts.of(userId);
  }
}
