export type UserRole = 'USER' | 'ADMIN';
export type UserStatus = 'ACTIVE' | 'BLOCKED';

/** Client-side mirror of the API's public user shape (see server toPublicUser). */
export interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: UserRole;
  status: UserStatus;
  profileImageUrl: string | null;
  lastLoginAt: string | null;
  createdAt: string;
}
