import mongoose from 'mongoose';
import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import connectDB from '@/lib/db/connect';
import User from '@/lib/models/User';
import SystemAdmin from '@/lib/models/SystemAdmin';
import School from '@/lib/models/School';
import RefreshToken from '@/lib/models/RefreshToken';
import { parseSubdomain } from '@/lib/middleware/resolveTenant';
import { generateRefreshToken, hashToken, getRefreshTokenExpiry } from '@/lib/auth/refreshToken';
import type { UserRole } from '@/types/user';

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
        slug: { label: 'School Slug', type: 'text' },
        rememberMe: { label: 'Remember Me', type: 'checkbox' },
      },
      async authorize(credentials) {
        try {
          if (!credentials?.email || !credentials?.password) return null;

          await connectDB();

          const slug = credentials.slug ?? null;

          if (slug) {
            const school = await School.findOne({ slug, isActive: true }).select('_id').lean();
            if (!school) return null;

            const schoolId = school._id as unknown as mongoose.Types.ObjectId;
            const user = await User.findOne({ email: credentials.email, schoolId, isActive: true } as Record<string, unknown>);
            if (!user) return null;

            const valid = await bcrypt.compare(credentials.password, user.passwordHash);
            if (!valid) return null;

            return {
              id: user._id.toString(),
              email: user.email,
              firstName: user.firstName,
              lastName: user.lastName,
              schoolId: user.schoolId.toString(),
              role: user.role as UserRole,
              rememberMe: credentials.rememberMe === 'true',
            };
          }

          const superAdmin = await SystemAdmin.findOne({ email: credentials.email, isActive: true });
          if (!superAdmin) return null;

          const valid = await bcrypt.compare(credentials.password, superAdmin.passwordHash);
          if (!valid) return null;

          return {
            id: superAdmin._id.toString(),
            email: superAdmin.email,
            firstName: superAdmin.name,
            lastName: '',
            schoolId: undefined,
            role: 'SUPER_ADMIN' as UserRole,
            rememberMe: credentials.rememberMe === 'true',
          };
        } catch {
          return null;
        }
      },
    }),
  ],
  session: {
    strategy: 'jwt',
    maxAge: 900,
  },
  callbacks: {
    async jwt({ token, user, account }) {
      if (user) {
        token.userId = user.id;
        token.schoolId = user.schoolId;
        token.role = user.role;
        token.firstName = user.firstName;
        token.lastName = user.lastName;
        token.rememberMe = (user as unknown as Record<string, unknown>).rememberMe as boolean;

        if (account?.provider === 'credentials' && token.schoolId) {
          try {
            await connectDB();
            const refreshTokenValue = generateRefreshToken();
            const expiresAt = getRefreshTokenExpiry(token.rememberMe ?? false);

            await RefreshToken.create({
              schoolId: token.schoolId,
              userId: token.userId,
              token: hashToken(refreshTokenValue),
              expiresAt,
              rememberMe: token.rememberMe ?? false,
            } as Record<string, unknown>);

            (token as unknown as Record<string, unknown>)._refreshToken = refreshTokenValue;
          } catch {
            (token as unknown as Record<string, unknown>)._refreshToken = null;
          }
        }
      }
      return token;
    },
    async session({ session, token }) {
      session.user.id = token.userId;
      session.user.schoolId = token.schoolId;
      session.user.role = token.role;
      session.user.firstName = token.firstName;
      session.user.lastName = token.lastName;
      return session;
    },
    async redirect({ url, baseUrl }) {
      try {
        const parsedUrl = new URL(url);
        const parsedBase = new URL(baseUrl);
        const baseHost = parsedBase.host;
        const baseDomain = baseHost.replace(/^(www|app|admin)\./, '').split(':')[0];

        if (
          parsedUrl.host === baseHost ||
          parsedUrl.host.endsWith('.' + baseDomain) ||
          parsedUrl.host.split(':')[0].endsWith('.localhost')
        ) {
          return url;
        }
      } catch {
        if (url.startsWith('/') && !url.startsWith('//')) {
          return url;
        }
      }
      return baseUrl;
    },
  },
  pages: {
    signIn: '/auth/login',
  },
};
