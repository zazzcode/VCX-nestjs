import {
  Directive,
  Field,
  ID,
  ObjectType,
  registerEnumType,
} from '@nestjs/graphql';
import { DateTimeScalar } from '@vcx/graphql';

export enum DeliveryStatus {
  PENDING = 'PENDING',
  DELIVERED = 'DELIVERED',
  FAILED = 'FAILED',
}

registerEnumType(DeliveryStatus, { name: 'DeliveryStatus' });

@ObjectType()
@Directive('@key(fields: "id")')
export class Delivery {
  @Field(() => ID)
  id: string;

  @Field(() => ID, { nullable: true })
  alertId: string | null;

  @Field()
  url: string;

  @Field(() => DeliveryStatus)
  status: DeliveryStatus;

  @Field()
  attempts: number;

  @Field(() => String, { nullable: true })
  lastError: string | null;

  @Field(() => DateTimeScalar)
  createdAt: Date;

  @Field(() => DateTimeScalar, { nullable: true })
  deliveredAt: Date | null;
}

export function toDelivery(row: {
  id: number;
  alertId: number | null;
  url: string;
  status: string;
  attempts: number;
  lastError: string | null;
  createdAt: Date;
  deliveredAt: Date | null;
}): Delivery {
  const status =
    row.status === 'DELIVERED'
      ? DeliveryStatus.DELIVERED
      : row.status === 'PENDING'
        ? DeliveryStatus.PENDING
        : DeliveryStatus.FAILED;
  return {
    id: String(row.id),
    alertId: row.alertId === null ? null : String(row.alertId),
    url: row.url,
    status,
    attempts: row.attempts,
    lastError: row.lastError,
    createdAt: row.createdAt,
    deliveredAt: row.deliveredAt,
  };
}
