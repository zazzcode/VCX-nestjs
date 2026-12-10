import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('reports')
@Index(['userId'])
export class ReportEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 26 })
  userId: string;

  @Column({ length: 32 })
  kind: string;

  @Column({ length: 64 })
  storedName: string;

  @Column({ type: 'datetime', precision: 3 })
  createdAt: Date;
}
