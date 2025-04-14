export interface User {
  id?: number;
  username: string;
  email: string;
  password?: string;
  firstName: string;
  lastName: string;
  poste?: string;
  isAdmin: boolean;
  isDisabled: boolean;
  entity?: Entity;
}

export interface Entity {
  id?: number;
  name: string;
  description?: string;
}
