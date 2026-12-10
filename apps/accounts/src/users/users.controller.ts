import { Controller, Get, Query } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { Roles, ServiceToken } from '@vcx/internal-auth';
import lodash from 'lodash';
import { Role, type User } from './user.model.js';
import { UsersService, toUser } from './users.service.js';

export class ListUsersQuery {
  @IsOptional()
  @IsEnum(Role)
  role?: Role;

  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  limit?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset?: number;
}

export class SearchUsersQuery {
  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @IsEnum(Role)
  role?: Role;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

@Controller('internal/users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Roles('ADMIN')
  @Get()
  list(@Query() query: ListUsersQuery): Promise<User[]> {
    return this.users.page({
      role: query.role,
      q: query.q === undefined ? undefined : lodash.trimEnd(query.q),
      limit: query.limit,
      offset: query.offset,
    });
  }

  @Roles('ADMIN')
  @Get('search')
  search(@Query() query: SearchUsersQuery): Promise<User[]> {
    const q = query.q ?? '';
    return this.users.search(q, {
      role: query.role,
      limit: query.limit,
    });
  }

  @ServiceToken()
  @Get('lookup')
  async lookup(@Query('email') email: string): Promise<User | null> {
    const document = await this.users.byEmail(email);
    return document === null ? null : toUser(document);
  }
}
