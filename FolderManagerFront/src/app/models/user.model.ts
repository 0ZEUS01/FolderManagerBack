export interface User {
  id?: number;
  username: string;
  email: string;
  password?: string;
  entity?: Entity;
  isAdmin?: boolean;
}

export interface Entity {
  id?: number;
  name: string;
  description?: string;
}
