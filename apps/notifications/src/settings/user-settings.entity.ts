import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('user_settings')
export class UserSettingsEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 26, unique: true })
  userId: string;

  @Column({ type: 'text', nullable: true })
  webhookUrl: string | null;

  @Column({ type: 'boolean', default: true })
  email: boolean;

  @Column({ type: 'boolean', default: true })
  sms: boolean;

  @Column({ type: 'boolean', default: true })
  webhook: boolean;
}
