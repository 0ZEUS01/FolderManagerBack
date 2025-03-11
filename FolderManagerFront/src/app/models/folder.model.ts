import { User } from './user.model';
import { File } from './file.model';

export interface Folder {
  id?: number;
  name: string;
  parentFolder?: Folder | null;
  childFolders?: Folder[];
  files?: File[];
  owner?: User;
  createdAt?: Date;
  updatedAt?: Date;
}
