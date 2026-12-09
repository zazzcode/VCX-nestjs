import { CurrentUser, type TokenPayload } from '@vcx/internal-auth';
import { Parent, ResolveField, Resolver } from '@nestjs/graphql';
import { Alert } from './alert.model.js';
import { AlertsService } from './alerts.service.js';
import { requireOwnUser } from './require-own-user.js';
import { User } from './user.model.js';

@Resolver(() => User)
export class UserAlertsResolver {
  constructor(private readonly alertsOf: AlertsService) {}

  @ResolveField(() => [Alert])
  alerts(
    @Parent() user: User,
    @CurrentUser() caller: TokenPayload | undefined,
  ): Promise<Alert[]> {
    requireOwnUser(caller, user.id);
    return this.alertsOf.of(user.id);
  }
}
