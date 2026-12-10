import type { Document } from 'mongodb';

export interface DocumentRecord extends Document {
  _id: string;
  userId: string;

  storedName: string;

  originalName: string;
  mimeType: string;
  size: number;
  createdAt: Date;
}

export const DOCUMENTS_COLLECTION = 'documents';
