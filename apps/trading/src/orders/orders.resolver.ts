import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import {
  Args,
  ID,
  Parent,
  Query,
  ResolveField,
  ResolveReference,
  Resolver,
} from '@nestjs/graphql';
import { CurrentUser, UserId, type TokenPayload } from '@vcx/internal-auth';
import { Order } from './order.model.js';
import { OrdersService } from './orders.service.js';
import { User } from './user.model.js';

@Resolver(() => Order)
export class OrdersResolver {
  constructor(private readonly orders: OrdersService) {}

  @Query(() => [Order], { name: 'orders' })
  placedByCaller(@UserId() userId: string): Promise<Order[]> {
    return this.orders.byUser(userId);
  }

  @Query(() => Order, { nullable: true })
  async order(
    @CurrentUser() caller: TokenPayload,
    @Args('id', { type: () => ID }) id: string,
  ): Promise<Order | null> {
    const whole = Number(id);
    if (!Number.isInteger(whole)) {
      throw new BadRequestException(
        `An order is asked for by its number: ${JSON.stringify(id)} is not one`,
      );
    }
    const order = await this.orders.byId(whole);
    if (order === null) {
      throw new NotFoundException(`There is no order ${id}`);
    }
    if (order.userId !== caller.sub && caller.role !== 'ADMIN') {
      throw new ForbiddenException(
        'An order is read by the user who placed it',
      );
    }
    return order;
  }

  @ResolveReference()
  async reference(
    @Parent() reference: { id: string },
    @CurrentUser() caller: TokenPayload,
  ): Promise<Order> {
    const order = await this.orders.byId(Number(reference.id));
    if (order === null) {
      throw new NotFoundException(`There is no order ${reference.id}`);
    }
    if (order.userId !== caller.sub && caller.role !== 'ADMIN') {
      throw new ForbiddenException(
        'An order is read by the user who placed it',
      );
    }
    return order;
  }

  @ResolveField(() => User)
  user(@Parent() order: Order): User {
    return order.user ?? { id: order.userId, orders: [] };
  }
}

@Resolver(() => User)
export class UserOrdersResolver {
  constructor(private readonly orders: OrdersService) {}

  @ResolveReference()
  reference(@Parent() reference: { id: string }): User {
    return { id: reference.id, orders: [] };
  }

  @ResolveField('orders', () => [Order])
  placedByUser(
    @CurrentUser() caller: TokenPayload,
    @Parent() user: User,
  ): Promise<Order[]> {
    if (caller.sub !== user.id && caller.role !== 'ADMIN') {
      throw new ForbiddenException(
        'Orders are read by the user who placed them',
      );
    }
    return this.orders.byUser(user.id);
  }
}
