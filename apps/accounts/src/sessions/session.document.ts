import type { Document } from 'mongodb';

export interface SessionDocument extends Document {
  _id: string;
  userId: string;
  revokedAt: Date | null;
  expiresAt: Date;
  createdAt: Date;
}

export const SESSIONS_COLLECTION = 'sessions';
