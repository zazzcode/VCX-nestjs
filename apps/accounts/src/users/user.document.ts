import type { Document } from 'mongodb';
import { Role } from './user.model.js';

export type Preferences = {
  theme: string;
  language: string;
  currency: string;
  marketingEmails: string;
};

export interface UserDocument extends Document {
  _id: string;
  email: string;
  displayName: string;

  passwordHash: string;
  role: Role;
  preferences: Preferences;
  avatarUrl: string | null;
  createdAt: Date;
  updatedAt: Date;

  failedAttempts: number;
  lockedUntil: Date | null;

  resetCode: string | null;
}

export const USERS_COLLECTION = 'users';
