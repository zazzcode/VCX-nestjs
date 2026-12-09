import { Controller, Get, NotFoundException, Param, Res } from '@nestjs/common';
import { Public } from '@vcx/internal-auth';
import type { Response } from 'express';
import { AnnouncementsService } from './announcements.service.js';

@Public()
@Controller('internal/announcements')
export class AnnouncementHtmlController {
  constructor(private readonly announcements: AnnouncementsService) {}

  @Get(':id/html')
  async html(@Param('id') id: string, @Res() response: Response) {
    const announcement = await this.announcements.byId(Number(id));
    if (announcement === null) {
      throw new NotFoundException(`There is no announcement ${id}`);
    }
    response.render('announcement-html', {
      title: announcement.title,
      body: announcement.body,
    });
  }
}
