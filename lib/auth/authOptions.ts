import mongoose from 'mongoose';
import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import connectDB from '@/lib/db/connect';
import User from '@/lib/models/User';
import School from '@/lib/models/School';
import { parseSubdomain } from '@/lib/middleware/resolveTenant';

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
        slug: { label: 'School Slug', type: 'text' },
      },
      async authorize(credentials, req) {
        if (!credentials?.email || !credentials?.password) return null;

        let host: string | undefined;

        if (req?.headers && typeof (req.headers as Record<string, unknown>).get === 'function') {
          host = (req.headers as Headers).get('host') ?? undefined;
        } else {
          host = (req?.headers as Record<string, string | undefined>)?.host;
        }

        let slug = host ? parseSubdomain(host) : null;

        // On base-domain deployments (e.g. project.vercel.app), no subdomain
        // is detected. Fall back to the slug passed from the login form.
        if (!slug) {
          slug = credentials.slug || null;
        }

        await connectDB();

        let schoolId: mongoose.Types.ObjectId | null = null;

        if (slug) {
          const school = await School.findOne({ slug, isActive: true })
            .select('_id')
            .lean();
          if (school) {
            schoolId = school._id as unknown as mongoose.Types.ObjectId;
          }
        }

        // If slug-based lookup fails or is absent, look up user by email
        // across all schools in this deployment (single-tenant-safe fallback).
        if (!schoolId) {
          const userByEmail = await User.findOne({
            email: credentials.email,
            isActive: true,
          })
            .select('passwordHash schoolId role firstName lastName email')
            .lean();
          if (userByEmail) {
            const valid = await bcrypt.compare(
              credentials.password,
              userByEmail.passwordHash
            );
            if (!valid) return null;

            return {
              id: (userByEmail._id as mongoose.Types.ObjectId).toString(),
              email: userByEmail.email,
              firstName: userByEmail.firstName,
              lastName: userByEmail.lastName,
              schoolId: userByEmail.schoolId.toString(),
              role: userByEmail.role,
            };
          }
          return null;
        }

        const user = await User.findOne({
          email: credentials.email,
          schoolId,
          isActive: true,
        } as Record<string, unknown>);

        if (!user) return null;

        const valid = await bcrypt.compare(
          credentials?.password ?? '',
          user.passwordHash
        );

        if (!valid) return null;

        return {
          id: user._id.toString(),
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          schoolId: user.schoolId.toString(),
          role: user.role,
        };
      },
    }),
  ],
  session: { strategy: 'jwt' },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.userId = user.id;
        token.schoolId = user.schoolId;
        token.role = user.role;
        token.firstName = user.firstName;
        token.lastName = user.lastName;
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
