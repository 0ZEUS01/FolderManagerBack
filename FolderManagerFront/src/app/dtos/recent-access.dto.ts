export interface RecentAccessDTO {
  id: number;
  folderId?: number;
  name: string;
  type?: 'FOLDER' | 'FILE';
  lastAccessedAt?: string;
  accessTime?: string;
  contentType?: string;
  size?: number;
} 