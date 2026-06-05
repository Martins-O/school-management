import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import User from '@/lib/models/User';
import bcrypt from 'bcryptjs';
import { createStaffSchema, staffQuerySchema } from '@/lib/validation/staff';
import {
  apiSuccess,
  apiCreated,
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiServerError,
} from '@/lib/api/response';

const SALT_ROUNDS = 12;

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');

    const schoolId = session.user.schoolId;

    const { searchParams } = request.nextUrl;
    const parsed = staffQuerySchema.safeParse({
      page: searchParams.get('page') || undefined,
      limit: searchParams.get('limit') || undefined,
      search: searchParams.get('search') || undefined,
      role: searchParams.get('role') || undefined,
      isActive: searchParams.get('isActive') || undefined,
    });

    if (!parsed.success) {
      return apiBadRequest('Invalid query parameters');
    }

    const { page, limit, search, role, isActive } = parsed.data;

    await connectDB();

    const filter: Record<string, unknown> = { schoolId };

    if (session.user.role === 'TEACHER') {
      filter._id = session.user.id;
    }

    if (role) {
      filter.role = role;
    }

    if (isActive !== undefined) {
      filter.isActive = isActive;
    }

    if (search) {
      filter.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      User.find(filter)
        .select('-passwordHash')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    return apiSuccess({
      staff: users,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    logger.error('staff', 'GET /api/staff failed', error);
    return apiServerError();
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');
    if (session.user.role !== 'ADMIN') return apiForbidden('Only admins can create staff');

    const schoolId = session.user.schoolId;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiBadRequest('Invalid JSON body');
    }

    const parsed = createStaffSchema.safeParse(body);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0];
      return apiBadRequest(firstError.message);
    }

    const { firstName, lastName, email, role, assignedClassIds, assignedSubjectIds } =
      parsed.data;

    await connectDB();

    const existing = await User.findOne({ schoolId, email }).select('_id').lean();
    if (existing) {
      return apiBadRequest('A user with this email already exists in your school');
    }

    const tempPassword = crypto.randomUUID().slice(0, 12);
    const passwordHash = await bcrypt.hash(tempPassword, SALT_ROUNDS);

    const user = await User.create({
      schoolId,
      firstName,
      lastName,
      email,
      passwordHash,
      role,
      assignedClassIds: assignedClassIds ?? [],
      assignedSubjectIds: assignedSubjectIds ?? [],
      isActive: true,
    });

    return apiCreated({
      staff: {
        _id: user._id.toString(),
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        assignedClassIds: user.assignedClassIds,
        assignedSubjectIds: user.assignedSubjectIds,
        isActive: user.isActive,
        createdAt: user.createdAt,
      },
      temporaryPassword: tempPassword,
    });
  } catch (error) {
    logger.error('staff', 'POST /api/staff failed', error);
    return apiServerError();
  }
}
