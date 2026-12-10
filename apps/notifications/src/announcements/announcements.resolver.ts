import { Parent, Query, ResolveReference, Resolver } from '@nestjs/graphql';
import { Public } from '@vcx/internal-auth';
import { Announcement } from './announcement.model.js';
import { AnnouncementsService } from './announcements.service.js';

@Resolver(() => Announcement)
export class AnnouncementsResolver {
  constructor(private readonly announcements: AnnouncementsService) {}

  @Public()
  @Query(() => [Announcement], { name: 'announcements' })
  all(): Promise<Announcement[]> {
    return this.announcements.all();
  }

  @ResolveReference()
  reference(@Parent() reference: { id: string }): Promise<Announcement | null> {
    return this.announcements.byId(Number(reference.id));
  }
}
