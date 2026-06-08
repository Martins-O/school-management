import { DefaultSession, DefaultUser } from 'next-auth';
import { JWT } from 'next-auth/jwt';
import type { UserRole } from '@/types/user';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      schoolId?: string;
      role: UserRole;
      firstName: string;
      lastName: string;
    } & DefaultSession['user'];
  }

  interface User extends DefaultUser {
    schoolId?: string;
    role: UserRole;
    firstName: string;
    lastName: string;
    rememberMe?: boolean;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    userId: string;
    schoolId?: string;
    role: UserRole;
    firstName: string;
    lastName: string;
    rememberMe?: boolean;
  }
}
