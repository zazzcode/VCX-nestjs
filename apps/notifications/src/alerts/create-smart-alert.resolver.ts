import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { UserId } from '@vcx/internal-auth';
import { Alert } from './alert.model.js';
import { AlertsService } from './alerts.service.js';

@Resolver()
export class CreateSmartAlertResolver {
  constructor(private readonly alerts: AlertsService) {}

  @Mutation(() => Alert, { name: 'createSmartAlert' })
  create(
    @UserId() caller: string,
    @Args('expression', { type: () => String }) expression: string,
  ): Promise<Alert> {
    return this.alerts.createSmart(caller, expression);
  }
}
