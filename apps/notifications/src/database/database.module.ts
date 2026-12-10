import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlertEntity } from '../alerts/alert.entity.js';
import { AnnouncementEntity } from '../announcements/announcement.entity.js';
import { UserSettingsEntity } from '../settings/user-settings.entity.js';
import { DeliveryEntity } from '../webhooks/delivery.entity.js';
import { SqliteStore } from './sqlite.store.js';

@Global()
@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'sqljs',
      entities: [
        AnnouncementEntity,
        AlertEntity,
        DeliveryEntity,
        UserSettingsEntity,
      ],

      synchronize: true,

      autoSave: false,

      logging: false,
    }),
  ],
  providers: [SqliteStore],
  exports: [SqliteStore],
})
export class DatabaseModule {}
