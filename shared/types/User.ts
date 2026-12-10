export interface User {
  uid: string;
  displayName: string;
  email: string;
  createdAt: string;
}

export interface AuthenticatedRequestUser {
  uid: string;
  email: string;
  displayName?: string;
  emailVerified: boolean;
}
