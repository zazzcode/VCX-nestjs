import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity('markets')
@Index(['symbol'], { unique: true })
export class MarketEntity {
  @PrimaryColumn({ length: 16 })
  symbol: string;

  @Column({ length: 8 })
  baseAsset: string;

  @Column({ length: 8 })
  quoteAsset: string;

  @Column({ type: 'bigint' })
  referencePrice: string;

  @Column({ type: 'datetime', precision: 3, nullable: true })
  tickedAt: Date | null;
}
