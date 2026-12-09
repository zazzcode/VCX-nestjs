import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { Roles } from '@vcx/internal-auth';
import { PriceInput } from './alert.inputs.js';
import { AlertEvaluationService } from './alert-evaluation.service.js';
import { Delivery, toDelivery } from '../webhooks/delivery.model.js';
import type { DeliveryEntity } from '../webhooks/delivery.entity.js';

@Resolver()
export class EvaluateAlertsResolver {
  constructor(private readonly evaluation: AlertEvaluationService) {}

  @Roles('ADMIN')
  @Mutation(() => [Delivery], { name: 'evaluateAlerts' })
  async evaluate(
    @Args('prices', { type: () => [PriceInput] }) prices: PriceInput[],
  ): Promise<Delivery[]> {
    const records = await this.evaluation.evaluate(prices);
    return records.map((record: DeliveryEntity) => toDelivery(record));
  }
}
