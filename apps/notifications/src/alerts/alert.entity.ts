import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

export type AlertDirection = 'ABOVE' | 'BELOW';

@Entity('alerts')
export class AlertEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 26 })
  userId: string;

  @Column({ length: 16 })
  symbol: string;

  @Column({ type: 'varchar', length: 5 })
  direction: AlertDirection;

  @Column({ type: 'varchar', length: 40 })
  threshold: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  label: string | null;

  @Column({ type: 'text', nullable: true })
  expression: string | null;

  @Column({ type: 'boolean', default: true })
  enabled: boolean;

  @Column({ type: 'datetime', nullable: true })
  lastTriggeredAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;
}
