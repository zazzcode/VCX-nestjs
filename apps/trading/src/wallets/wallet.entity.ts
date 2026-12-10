import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('wallets')
@Index(['userId', 'asset'], { unique: true })
export class WalletEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 26 })
  userId: string;

  @Column({ length: 8 })
  asset: string;

  @Column({ type: 'bigint' })
  balance: string;
}
