export interface User {
  id?: number;
  username: string;
  email: string;
  password?: string;
  entity?: Entity;
}

export interface Entity {
  id?: number;
  name: string;
  description?: string;
}
