/** Base user type — populated from Entra token claims */
export interface User {
  id: number;
  email: string;
  displayName: string;
  roles: string[];
  isActive: boolean;
}

/** Standard API error response */
export interface ApiError {
  error: string;
}

/** Role constants — extend per app */
export type Role = 'Employee' | 'Admin';
