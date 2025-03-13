export interface FolderDTO {
  id: number;
  name: string;
  parentFolder?: FolderDTO | null;
  createdAt: string;
  updatedAt: string;
  subFolderIds: number[];
  fileIds: number[];
  permissions?: {
    canCreate: boolean;
    canRead: boolean;
    canUpdate: boolean;
    canDelete: boolean;
    isUserSpecific: boolean;
  };
} 