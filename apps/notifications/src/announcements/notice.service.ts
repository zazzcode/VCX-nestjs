import { renderFile } from 'ejs';
import path from 'node:path';
import { VIEWS_DIRECTORY } from './views.service.js';

export const NOTICE_TEMPLATE = 'announcement-notice';

export interface NoticeInput {
  title: string;
  body: string;
}

export function renderNotice(input: NoticeInput): Promise<string> {
  return renderFile(path.join(VIEWS_DIRECTORY, `${NOTICE_TEMPLATE}.ejs`), {
    title: input.title,
    body: input.body,
  });
}

export function plainNotice(input: NoticeInput): string {
  return `${input.title}\n\n${input.body}\n— VCX\n`;
}
