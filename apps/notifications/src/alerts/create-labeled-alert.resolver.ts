import { Logger } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { DecimalScalar } from '@vcx/graphql';
import { UserId } from '@vcx/internal-auth';
import { Alert, AlertDirection } from './alert.model.js';
import { AlertsService } from './alerts.service.js';

@Resolver()
export class CreateLabeledAlertResolver {
  private readonly logger = new Logger('AlertLabels');

  constructor(private readonly alerts: AlertsService) {}

  @Mutation(() => Alert, { name: 'createLabeledAlert' })
  create(
    @UserId() caller: string,
    @Args('label', { type: () => String }) label: string,
    @Args('symbol', { type: () => String }) symbol: string,
    @Args('direction', { type: () => AlertDirection })
    direction: AlertDirection,
    @Args('threshold', { type: () => DecimalScalar }) threshold: string,
  ): Promise<Alert> {
    this.logger.log(`label accepted: ${label}`);

    return this.alerts.create(caller, { symbol, direction, threshold, label });
  }
}
