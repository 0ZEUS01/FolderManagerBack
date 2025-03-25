export interface FileDTO {
  id?: number;
  name: string;
  path?: string;
  contentType?: string;
  mimeType?: string;
  size?: number;
  createdAt?: Date;
  updatedAt?: Date;
  permissions?: {
    canRead: boolean;
    canUpdate: boolean;
    canDelete: boolean;
    canCreate: boolean;
  };
} 