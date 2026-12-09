import { Body, Controller, Patch } from '@nestjs/common';
import { CurrentUser, type TokenPayload } from '@vcx/internal-auth';
import { UsersService, toUser } from '../users/users.service.js';

@Controller('internal/profile')
export class LegacyProfileController {
  constructor(private readonly users: UsersService) {}

  @Patch()
  async patch(
    @CurrentUser() caller: TokenPayload,
    @Body() changes: Record<string, unknown>,
  ) {
    await this.users.update(caller.sub, changes);
    const account = await this.users.documentById(caller.sub);
    return toUser(account!);
  }
}
