export interface FolderDTO {
  id: number;
  name: string;
  parentId: number | null;
  createdAt: string;
  updatedAt: string;
  subFolderIds: number[];
  fileIds: number[];
  pinned: boolean;
} 