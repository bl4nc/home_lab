export type UserRole = 'admin' | 'viewer';

export type User = {
  id: number;
  username: string;
  passwordHash: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
};
