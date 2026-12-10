import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

export type DeliveryStatus = 'PENDING' | 'DELIVERED' | 'FAILED';

@Entity('deliveries')
@Index('deliveries_user_idx', ['userId'])
export class DeliveryEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'integer', nullable: true })
  alertId: number | null;

  @Column({ length: 26 })
  userId: string;

  @Column({ type: 'text' })
  url: string;

  @Column({ type: 'varchar', length: 9 })
  status: DeliveryStatus;

  @Column({ type: 'integer', default: 1 })
  attempts: number;

  @Column({ type: 'text', nullable: true })
  lastError: string | null;

  @Column({ type: 'text', nullable: true })
  responseBody: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'datetime', nullable: true })
  deliveredAt: Date | null;
}
