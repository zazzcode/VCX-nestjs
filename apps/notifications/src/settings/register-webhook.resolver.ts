import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { UserId } from '@vcx/internal-auth';
import { UserSettings } from './user-settings.model.js';
import { UserSettingsService } from './user-settings.service.js';

@Resolver()
export class RegisterWebhookResolver {
  constructor(private readonly settings: UserSettingsService) {}

  @Mutation(() => UserSettings, { name: 'registerWebhook' })
  register(
    @UserId() caller: string,
    @Args('url', { type: () => String }) url: string,
  ): Promise<UserSettings> {
    return this.settings.registerWebhook(caller, url);
  }
}
