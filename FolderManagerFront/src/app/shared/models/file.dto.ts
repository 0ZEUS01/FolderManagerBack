export interface FileDTO {
  id: number;
  name: string;
  size: number;
  mimeType: string;
  folderId: number | null;
  createdAt: string;
  updatedAt: string;
} 