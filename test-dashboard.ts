import mongoose from 'mongoose';
import connectDB from './lib/db/connect';
import Student from './lib/models/Student';
import User from './lib/models/User';
import Attendance from './lib/models/Attendance';
import Fee from './lib/models/Fee';
import Timetable from './lib/models/Timetable';
import School from './lib/models/School';
import Subject from './lib/models/Subject';
import Class from './lib/models/Class';

async function test() {
  await connectDB();
  const school = await School.findOne();
  const schoolId = school._id.toString();

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dateFilter = { $gte: today, $lt: tomorrow } as Record<string, unknown>;

  try {
    const [
      studentCount,
      staffCount,
      attendanceToday,
      attendanceTotal,
      feeAggregation,
      schoolData,
      recentAttendanceRaw,
      timetableEntries,
    ] = await Promise.all([
      Student.countDocuments({ schoolId, status: 'ACTIVE' }),
      User.countDocuments({ schoolId, isActive: true }),
      Attendance.countDocuments({
        schoolId,
        date: dateFilter,
        status: 'PRESENT',
      } as Record<string, unknown>),
      Attendance.countDocuments({
        schoolId,
        date: dateFilter,
      } as Record<string, unknown>),
      Fee.aggregate([
        { $match: { schoolId: new mongoose.Types.ObjectId(schoolId), status: { $ne: 'PAID' } } },
        { $group: { _id: null, totalOwed: { $sum: '$amount' } } },
      ]),
      School.findById(schoolId).select('currency name').lean(),
      Attendance.find({
        schoolId,
        date: dateFilter,
      } as Record<string, unknown>)
        .populate('studentId', 'firstName lastName')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      Timetable.find({
        schoolId,
      })
        .populate('subjectId', 'name')
        .populate('classId', 'name')
        .sort({ dayOfWeek: 1, startTime: 1 })
        .limit(10)
        .lean(),
    ]);
    console.log("SUCCESS!");
  } catch (err) {
    console.error("ERROR CAUGHT:");
    console.error(err);
  }
  process.exit(0);
}

test();
