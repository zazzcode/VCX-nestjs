import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import { OrderSide } from '../orders/order.entity.js';

@Entity('trades')
@Index(['symbol', 'executedAt'])
@Index(['orderId', 'tickId'], { unique: true })
export class TradeEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int' })
  orderId: number;

  @Column({ type: 'varchar', length: 32, nullable: true })
  tickId: string | null;

  @Column({ length: 26 })
  userId: string;

  @Column({ length: 16 })
  symbol: string;

  @Column({ type: 'enum', enum: OrderSide })
  side: OrderSide;

  @Column({ type: 'bigint' })
  price: string;

  @Column({ type: 'bigint' })
  quantity: string;

  @Column({ type: 'bigint' })
  fee: string;

  @Column({ type: 'datetime', precision: 3 })
  executedAt: Date;
}
