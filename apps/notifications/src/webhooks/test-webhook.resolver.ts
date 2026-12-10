import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { UserId } from '@vcx/internal-auth';
import { Delivery, toDelivery } from './delivery.model.js';
import { DeliveryService } from './delivery.service.js';

@Resolver()
export class TestWebhookResolver {
  constructor(private readonly deliveries: DeliveryService) {}

  @Mutation(() => Delivery, { name: 'testWebhook' })
  async test(
    @UserId() caller: string,
    @Args('url', { type: () => String }) url: string,
  ): Promise<Delivery> {
    const record = await this.deliveries.deliverToUnchecked(
      { alertId: null, userId: caller, url },
      { event: 'webhook-test', url },
    );
    return toDelivery(record);
  }
}
