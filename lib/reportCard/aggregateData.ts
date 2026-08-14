import mongoose from 'mongoose';
import connectDB from '@/lib/db/connect';
import Student from '@/lib/models/Student';
import Grade from '@/lib/models/Grade';
import Attendance from '@/lib/models/Attendance';
import School from '@/lib/models/School';
import Class from '@/lib/models/Class';
import User from '@/lib/models/User';
import TermRemark from '@/lib/models/TermRemark';
import '@/lib/models/Subject';
import { deriveLetterGrade } from '@/utils/grading';

export interface GradeEntry {
  subjectName: string;
  subjectCode: string;
  score: number;
  maxScore: number;
  percentage: number;
  letterGrade?: string;
  remarks?: string;
}

export interface AttendanceSummary {
  present: number;
  absent: number;
  late: number;
  excused: number;
  total: number;
}

export interface ReportCardData {
  school: { name: string; address: string };
  student: {
    firstName: string;
    lastName: string;
    dateOfBirth: string;
    gender: string;
    level: string;
    status: string;
  };
  className: string;
  classTeacher: string;
  term: string;
  academicYear: string;
  grades: GradeEntry[];
  attendance: AttendanceSummary | null;
  termRemark?: string;
}

export async function aggregateReportCard(
  schoolId: string,
  studentId: string,
  term: string,
  academicYear: string
): Promise<ReportCardData> {
  await connectDB();

  const school = await School.findById(schoolId)
    .select('name address gradingConfig academicYearConfig')
    .lean();
  if (!school) throw new Error('School not found');

  const student = await Student.findOne({ _id: studentId, schoolId })
    .select('firstName lastName dateOfBirth gender level classId status')
    .lean();
  if (!student) throw new Error('Student not found');

  const classDoc = await Class.findOne({ _id: student.classId, schoolId })
    .select('name teacherId')
    .lean();

  let classTeacher = '';
  if (classDoc?.teacherId) {
    const teacher = await User.findOne({ _id: classDoc.teacherId, schoolId })
      .select('firstName lastName')
      .lean();
    if (teacher) {
      classTeacher = `${teacher.firstName} ${teacher.lastName}`;
    }
  }

  const grades = await Grade.find({
    schoolId,
    studentId,
    term,
    academicYear,
  })
    .populate('subjectId', 'name code')
    .sort({ createdAt: 1 })
    .lean();

  const isLetterMode = school.gradingConfig.mode === 'LETTER';
  const boundaries = school.gradingConfig.boundaries ?? [];
  const gradeEntries: GradeEntry[] = grades.map((g) => {
    const subject = g.subjectId as unknown as { name: string; code: string };
    const pct = g.maxScore > 0 ? (g.score / g.maxScore) * 100 : 0;
    return {
      subjectName: subject?.name ?? 'Unknown',
      subjectCode: subject?.code ?? '',
      score: g.score,
      maxScore: g.maxScore,
      percentage: Math.round(pct * 100) / 100,
      letterGrade: isLetterMode ? deriveLetterGrade(g.score, g.maxScore, boundaries) : '',
      remarks: (g as unknown as { remarks?: string }).remarks ?? '',
    };
  });

  let attendanceSummary: AttendanceSummary | null = null;

  const termConfig = school.academicYearConfig.terms.find(
    (t) => t.name === term
  );

  if (termConfig) {
    const endDate = new Date(termConfig.endDate);
    endDate.setHours(23, 59, 59, 999);

    const records = await Attendance.aggregate([
      {
        $match: {
          schoolId: new mongoose.Types.ObjectId(schoolId),
          studentId: new mongoose.Types.ObjectId(studentId),
          date: { $gte: termConfig.startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: null,
          present: { $sum: { $cond: [{ $eq: ['$status', 'PRESENT'] }, 1, 0] } },
          absent: { $sum: { $cond: [{ $eq: ['$status', 'ABSENT'] }, 1, 0] } },
          late: { $sum: { $cond: [{ $eq: ['$status', 'LATE'] }, 1, 0] } },
          excused: { $sum: { $cond: [{ $eq: ['$status', 'EXCUSED'] }, 1, 0] } },
          total: { $sum: 1 },
        },
      },
    ]);

    if (records.length > 0) {
      attendanceSummary = {
        present: records[0].present,
        absent: records[0].absent,
        late: records[0].late,
        excused: records[0].excused,
        total: records[0].total,
      };
    } else {
      attendanceSummary = { present: 0, absent: 0, late: 0, excused: 0, total: 0 };
    }
  }

  let termRemark = '';
  const remarkDoc = await TermRemark.findOne({
    schoolId,
    studentId,
    term,
    academicYear,
  })
    .select('remarks')
    .lean();
  if (remarkDoc) {
    termRemark = (remarkDoc as unknown as { remarks: string }).remarks ?? '';
  }

  return {
    school: { name: school.name, address: school.address },
    student: {
      firstName: student.firstName,
      lastName: student.lastName,
      dateOfBirth: student.dateOfBirth
        ? new Date(student.dateOfBirth).toISOString().split('T')[0]
        : '',
      gender: student.gender,
      level: student.level,
      status: student.status,
    },
    className: classDoc?.name ?? '',
    classTeacher,
    term,
    academicYear,
    grades: gradeEntries,
    attendance: attendanceSummary,
    termRemark,
  };
}
