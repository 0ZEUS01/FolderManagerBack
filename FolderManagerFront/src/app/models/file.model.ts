import { Folder } from './folder.model';

export interface File {
  id?: number;
  name: string;
  contentType?: string;
  size?: number;
  parentFolder?: Folder;
  path?: string;
  createdAt?: Date;
  updatedAt?: Date;
}
