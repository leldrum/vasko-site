export type UserRole = 'ADMIN' | 'MEMBER';

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'Administrateur',
  MEMBER: 'Membre'
};

/** Compte tel que renvoyé par l'API (jamais de mot de passe). */
export interface UserSummary {
  id: number;
  name: string;
  firstName: string;
  mail: string;
  role: UserRole;
  mustChangePassword: boolean;
  mediaCount: number;
}

/** Utilisateur connecté (GET /users/me). */
export interface User {
  id: number;
  name: string;
  firstName: string;
  mail: string;
  role: UserRole;
  mustChangePassword?: boolean | null;
}

export interface Userlogin {
  mail: string;
  password: string;
}

export interface CreateUserInput {
  name: string;
  firstName: string;
  mail: string;
  password: string;
  role: UserRole;
}
