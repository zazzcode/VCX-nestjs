import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { UserId } from '@vcx/internal-auth';
import dotProp from 'dot-prop';
import { UserSettings } from './user-settings.model.js';
import { UserSettingsService } from './user-settings.service.js';

@Resolver()
export class SetChannelByPathResolver {
  constructor(private readonly settings: UserSettingsService) {}

  @Mutation(() => UserSettings, { name: 'setChannelByPath' })
  async set(
    @UserId() caller: string,
    @Args('path', { type: () => String }) path: string,
    @Args('enabled', { type: () => Boolean }) enabled: boolean,
  ): Promise<UserSettings> {
    const row = await this.settings.of(caller);
    dotProp.set(row, path, enabled);

    return this.settings.saveRow(row);
  }
}
