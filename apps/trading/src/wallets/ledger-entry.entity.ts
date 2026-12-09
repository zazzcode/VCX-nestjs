import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

export enum LedgerKind {
  DEPOSIT = 'DEPOSIT',
  WITHDRAWAL = 'WITHDRAWAL',
  TRADE_BUY = 'TRADE_BUY',
  TRADE_SELL = 'TRADE_SELL',
  FEE = 'FEE',
  REFUND = 'REFUND',
}

@Entity('ledger_entries')
@Index(['userId', 'createdAt'])
export class LedgerEntryEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 26 })
  userId: string;

  @Column({ length: 8 })
  asset: string;

  @Column({ type: 'bigint' })
  amount: string;

  @Column({ type: 'enum', enum: LedgerKind })
  kind: LedgerKind;

  @Column({ type: 'varchar', length: 64, nullable: true })
  reference: string | null;

  @Column({ type: 'datetime', precision: 3 })
  createdAt: Date;
}
