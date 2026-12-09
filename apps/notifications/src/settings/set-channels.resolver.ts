import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { UserId } from '@vcx/internal-auth';
import { ChannelsInput } from './channels.input.js';
import { UserSettings } from './user-settings.model.js';
import { UserSettingsService } from './user-settings.service.js';

@Resolver()
export class SetChannelsResolver {
  constructor(private readonly settings: UserSettingsService) {}

  @Mutation(() => UserSettings, { name: 'setChannels' })
  set(
    @UserId() caller: string,
    @Args('input', { type: () => ChannelsInput }) input: ChannelsInput,
  ): Promise<UserSettings> {
    return this.settings.setChannels(caller, input);
  }
}
