import { UseInterceptors } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { UserId } from '@vcx/internal-auth';
import { CreateAlertInput } from './alert.inputs.js';
import { Alert } from './alert.model.js';
import { AlertsService } from './alerts.service.js';
import { LabelRecordInterceptor } from './label-record.interceptor.js';

@Resolver()
export class CreateAlertResolver {
  constructor(private readonly alerts: AlertsService) {}

  @UseInterceptors(LabelRecordInterceptor)
  @Mutation(() => Alert, { name: 'createAlert' })
  create(
    @UserId() caller: string,
    @Args('input', { type: () => CreateAlertInput }) input: CreateAlertInput,
  ): Promise<Alert> {
    return this.alerts.create(caller, input);
  }
}
