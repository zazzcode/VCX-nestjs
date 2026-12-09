import { Controller, Get, Headers, Injectable } from '@nestjs/common';
import { Public } from '@vcx/internal-auth';
import { UsersService, toUser } from '../users/users.service.js';

@Injectable()
@Public()
@Controller('internal')
export class LegacyMeController {
  constructor(private readonly users: UsersService) {}

  @Get('me')
  async me(@Headers('x-user-id') userId: string) {
    const account = await this.users.documentById(userId);
    return account === null ? null : toUser(account);
  }
}
