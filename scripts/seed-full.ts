import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'

const MONGODB_URI = process.env.MONGODB_URI ?? 'mongodb://localhost:27017/school-management'
const SALT_ROUNDS = 12

function randomInt(min: number, max: number) { return Math.floor(Math.random() * (max - min + 1)) + min }

function pick<T>(arr: readonly T[]): T { return arr[Math.floor(Math.random() * arr.length)] }

const NIGERIAN_PREFIXES = ['0803', '0806', '0703', '0814', '0903', '0805', '0706', '0818']
function nigerianPhone() { return pick(NIGERIAN_PREFIXES) + String(randomInt(1000000, 9999999)) }

function guardianEmail(name: string, lastName: string) {
  return `${name.toLowerCase()}.${lastName.toLowerCase()}@gmail.com`
}

const GUARDIAN_RELATIONSHIPS = ['Father', 'Mother', 'Guardian'] as const

const PRIMARY_FIRST_NAMES = [
  'Amara', 'Bayo', 'Chinwe', 'Dapo', 'Efe', 'Folake', 'Gozie', 'Hauwa',
  'Ikenna', 'Jumoke', 'Kemi', 'Lola', 'Musa', 'Ngozi', 'Obinna', 'Precious',
  'Queen', 'Rotimi', 'Sade', 'Tunde', 'Uche', 'Victor', 'Wumi', 'Yemi',
  'Zainab', 'Ada', 'Bola', 'Chioma', 'Dele', 'Ejiro', 'Fatima', 'Gombe',
  'Halima', 'Ifeanyi', 'Jide', 'Kelechi', 'Lamidi', 'Mojisola', 'Nonso', 'Oluchi',
]
const SECONDARY_FIRST_NAMES = [
  'Adaobi', 'Babatunde', 'Chidi', 'Damilola', 'Ekene', 'Femi',
  'Gloria', 'Ibrahim', 'Joy', 'Kunle', 'Mariam', 'Nneka',
]
const LAST_NAMES = [
  'Okonkwo', 'Adebayo', 'Okafor', 'Akinlade', 'Eze', 'Nwosu',
  'Ogunlade', 'Ibrahim', 'Bello', 'Aliyu', 'Udeh', 'Williams',
  'Adebisi', 'Nnadi', 'Okoro', 'Bakare', 'Johnson', 'Brown',
  'Ike', 'Pan', 'James', 'Roe', 'Taylor', 'James',
]
const CATEGORIES = ['BUG', 'FEATURE_REQUEST', 'IMPROVEMENT', 'OTHER'] as const
const FEEDBACK_SUBJECTS = [
  'Attendance module is very helpful',
  'Would like parent SMS notifications',
  'Grade import from Excel would save time',
  'Dashboard loading is slow',
  'Report card PDF should include school logo',
]

function generateDOB(level: string): Date {
  const year = level === 'PRIMARY' ? randomInt(2013, 2019) : randomInt(2007, 2011)
  return new Date(randomInt(1, 12), randomInt(0, 11), randomInt(1, 28))
}

function pickScore(): number {
  const r = Math.random()
  if (r < 0.05) return randomInt(90, 100)
  if (r < 0.25) return randomInt(75, 89)
  if (r < 0.55) return randomInt(60, 74)
  if (r < 0.80) return randomInt(45, 59)
  if (r < 0.95) return randomInt(30, 44)
  return randomInt(15, 29)
}

function pickAttendanceStatus(): string {
  const r = Math.random()
  if (r < 0.80) return 'PRESENT'
  if (r < 0.87) return 'ABSENT'
  if (r < 0.94) return 'LATE'
  return 'EXCUSED'
}

function generateSchoolDays(startDate: Date, count: number): Date[] {
  const dates: Date[] = []
  const d = new Date(startDate)
  while (dates.length < count) {
    const day = d.getDay()
    if (day !== 0 && day !== 6) dates.push(new Date(d))
    d.setDate(d.getDate() - 1)
  }
  dates.reverse()
  return dates
}

async function seed() {
  await mongoose.connect(MONGODB_URI)
  console.log('Connected to MongoDB')

  const db = mongoose.connection.db!

  let SCHOOL_ID: mongoose.Types.ObjectId
  const ACADEMIC_YEAR = '2025/2026'
  const TERMS = ['First Term', 'Second Term', 'Third Term'] as const
  const now = new Date()
  const termOneStart = new Date('2025-09-09')
  const termOneEnd = new Date('2025-12-19')
  const termTwoStart = new Date('2026-01-06')
  const termTwoEnd = new Date('2026-04-03')
  const termThreeStart = new Date('2026-04-20')
  const termThreeEnd = new Date('2026-07-10')

  const schoolData = {
    name: 'EduCare International Schools',
    slug: 'educare',
    type: 'BOTH',
    address: '42 Education Avenue, Ikeja, Lagos State',
    contactEmail: 'info@educare.edu.ng',
    currency: 'NGN',
    academicYearConfig: {
      currentYear: ACADEMIC_YEAR,
      terms: [
        { name: 'First Term', startDate: termOneStart, endDate: termOneEnd },
        { name: 'Second Term', startDate: termTwoStart, endDate: termTwoEnd },
        { name: 'Third Term', startDate: termThreeStart, endDate: termThreeEnd },
      ],
    },
    gradingConfig: { mode: 'PERCENTAGE' },
    isActive: true,
    createdAt: now,
    updatedAt: now,
  }

  const existingSchool = await db.collection('schools').findOne({ slug: 'educare' })
  if (existingSchool) {
    SCHOOL_ID = existingSchool._id
    const collections = ['users', 'students', 'classes', 'subjects', 'attendances', 'grades', 'timetables', 'feestructures', 'fees', 'reportcardtemplates', 'refreshTokens', 'feedbacks', 'notifications', 'emailqueues']
    for (const coll of collections) {
      await db.collection(coll).deleteMany({ schoolId: SCHOOL_ID })
    }
    console.log('Old educare data cleared')

    await db.collection('schools').updateOne(
      { _id: SCHOOL_ID },
      { $set: schoolData }
    )
    console.log('School updated: EduCare International Schools (educare)')
  } else {
    SCHOOL_ID = new mongoose.Types.ObjectId()
    await db.collection('schools').insertOne({ _id: SCHOOL_ID, ...schoolData })
    console.log('School created: EduCare International Schools (educare)')
  }

  const ADMIN_ID = new mongoose.Types.ObjectId()
  const TEACHER1_ID = new mongoose.Types.ObjectId()
  const TEACHER2_ID = new mongoose.Types.ObjectId()
  const TEACHER3_ID = new mongoose.Types.ObjectId()

  const adminHash = await bcrypt.hash('Admin@123', SALT_ROUNDS)
  const teacherHash = await bcrypt.hash('Teacher@123', SALT_ROUNDS)

  const defaultPrefs = { defaults: { inApp: true, email: true, sms: false }, overrides: {} }
  const users = [
    { _id: ADMIN_ID, schoolId: SCHOOL_ID, firstName: 'Chidi', lastName: 'Okonkwo', email: 'admin@educare.edu', passwordHash: adminHash, role: 'ADMIN', assignedClassIds: [], assignedSubjectIds: [], notificationPreferences: defaultPrefs, isActive: true, createdAt: now, updatedAt: now },
    { _id: TEACHER1_ID, schoolId: SCHOOL_ID, firstName: 'Funke', lastName: 'Adebayo', email: 'teacher.primary@educare.edu', passwordHash: teacherHash, role: 'TEACHER', assignedClassIds: [], assignedSubjectIds: [], notificationPreferences: defaultPrefs, isActive: true, createdAt: now, updatedAt: now },
    { _id: TEACHER2_ID, schoolId: SCHOOL_ID, firstName: 'Emeka', lastName: 'Okafor', email: 'teacher.jss@educare.edu', passwordHash: teacherHash, role: 'TEACHER', assignedClassIds: [], assignedSubjectIds: [], notificationPreferences: defaultPrefs, isActive: true, createdAt: now, updatedAt: now },
    { _id: TEACHER3_ID, schoolId: SCHOOL_ID, firstName: 'Ngozi', lastName: 'Eze', email: 'teacher.general@educare.edu', passwordHash: teacherHash, role: 'TEACHER', assignedClassIds: [], assignedSubjectIds: [], notificationPreferences: defaultPrefs, isActive: true, createdAt: now, updatedAt: now },
  ]
  await db.collection('users').insertMany(users)
  console.log('Users created (1 admin + 3 teachers)')

  const CLASS_NAMES = [
    { name: 'Primary 1', level: 'PRIMARY' },
    { name: 'Primary 2', level: 'PRIMARY' },
    { name: 'Primary 3', level: 'PRIMARY' },
    { name: 'Primary 4', level: 'PRIMARY' },
    { name: 'Primary 5', level: 'PRIMARY' },
    { name: 'Primary 6', level: 'PRIMARY' },
    { name: 'JSS 1', level: 'SECONDARY' },
    { name: 'JSS 2', level: 'SECONDARY' },
    { name: 'JSS 3', level: 'SECONDARY' },
  ]

  const TEACHER_ASSIGNMENTS = [
    { classIdx: 0, teacherId: TEACHER1_ID },
    { classIdx: 1, teacherId: TEACHER1_ID },
    { classIdx: 2, teacherId: TEACHER3_ID },
    { classIdx: 3, teacherId: TEACHER3_ID },
    { classIdx: 4, teacherId: TEACHER1_ID },
    { classIdx: 5, teacherId: TEACHER3_ID },
    { classIdx: 6, teacherId: TEACHER2_ID },
    { classIdx: 7, teacherId: TEACHER2_ID },
    { classIdx: 8, teacherId: TEACHER2_ID },
  ]

  const classes: {
    _id: mongoose.Types.ObjectId;
    schoolId: mongoose.Types.ObjectId;
    name: string;
    level: string;
    academicYear: string;
    teacherId: mongoose.Types.ObjectId;
    studentIds: mongoose.Types.ObjectId[];
    createdAt: Date;
    updatedAt: Date;
  }[] = CLASS_NAMES.map((c, i) => ({
    _id: new mongoose.Types.ObjectId(),
    schoolId: SCHOOL_ID,
    name: c.name,
    level: c.level,
    academicYear: ACADEMIC_YEAR,
    teacherId: TEACHER_ASSIGNMENTS[i].teacherId,
    studentIds: [],
    createdAt: now,
    updatedAt: now,
  }))
  await db.collection('classes').insertMany(classes)
  const classIds = classes.map((c) => c._id)
  console.log('Classes created:', CLASS_NAMES.map((c) => c.name).join(', '))

  const subjects = [
    { _id: new mongoose.Types.ObjectId(), schoolId: SCHOOL_ID, name: 'English', code: 'ENG-P', level: 'PRIMARY', isActive: true, createdAt: now, updatedAt: now },
    { _id: new mongoose.Types.ObjectId(), schoolId: SCHOOL_ID, name: 'Mathematics', code: 'MATH-P', level: 'PRIMARY', isActive: true, createdAt: now, updatedAt: now },
    { _id: new mongoose.Types.ObjectId(), schoolId: SCHOOL_ID, name: 'Science', code: 'SCI-P', level: 'PRIMARY', isActive: true, createdAt: now, updatedAt: now },
    { _id: new mongoose.Types.ObjectId(), schoolId: SCHOOL_ID, name: 'Social Studies', code: 'SOC-P', level: 'PRIMARY', isActive: true, createdAt: now, updatedAt: now },
    { _id: new mongoose.Types.ObjectId(), schoolId: SCHOOL_ID, name: 'English', code: 'ENG-S', level: 'SECONDARY', isActive: true, createdAt: now, updatedAt: now },
    { _id: new mongoose.Types.ObjectId(), schoolId: SCHOOL_ID, name: 'Mathematics', code: 'MATH-S', level: 'SECONDARY', isActive: true, createdAt: now, updatedAt: now },
    { _id: new mongoose.Types.ObjectId(), schoolId: SCHOOL_ID, name: 'Science', code: 'SCI-S', level: 'SECONDARY', isActive: true, createdAt: now, updatedAt: now },
    { _id: new mongoose.Types.ObjectId(), schoolId: SCHOOL_ID, name: 'History', code: 'HIS-S', level: 'SECONDARY', isActive: true, createdAt: now, updatedAt: now },
    { _id: new mongoose.Types.ObjectId(), schoolId: SCHOOL_ID, name: 'French', code: 'FR-S', level: 'SECONDARY', isActive: true, createdAt: now, updatedAt: now },
    { _id: new mongoose.Types.ObjectId(), schoolId: SCHOOL_ID, name: 'ICT', code: 'ICT-S', level: 'SECONDARY', isActive: false, createdAt: now, updatedAt: now },
  ]
  await db.collection('subjects').insertMany(subjects)
  const primarySubjects = subjects.filter((s) => s.level === 'PRIMARY' && s.isActive)
  const secondarySubjects = subjects.filter((s) => s.level === 'SECONDARY' && s.isActive)
  console.log('Subjects created (ICT-S is inactive)')

  const students: Record<string, unknown>[] = []
  let studentCounter = 0

  for (let ci = 0; ci < classes.length; ci++) {
    const cls = classes[ci]
    const isPrimary = cls.level === 'PRIMARY'
    const namePool = isPrimary ? PRIMARY_FIRST_NAMES : SECONDARY_FIRST_NAMES
    const count = isPrimary ? 8 : 4

    for (let si = 0; si < count; si++) {
      const first = namePool[studentCounter % namePool.length]
      const last = pick(LAST_NAMES)
      const gender = pick(['MALE', 'FEMALE'] as const)
      const studentId = new mongoose.Types.ObjectId()
      const isWithdrawn = ci === 0 && si === 0

      students.push({
        _id: studentId,
        schoolId: SCHOOL_ID,
        firstName: first,
        lastName: last,
        dateOfBirth: generateDOB(cls.level),
        gender,
        level: cls.level,
        classId: cls._id,
        enrollmentDate: new Date('2024-09-01'),
        status: isWithdrawn ? 'WITHDRAWN' : 'ACTIVE',
        guardians: [
          {
            name: `${pick(LAST_NAMES)} ${last}`,
            relationship: pick(GUARDIAN_RELATIONSHIPS),
            phone: nigerianPhone(),
            email: guardianEmail(first, last),
          },
          {
            name: `${pick(LAST_NAMES)} ${last}`,
            relationship: 'Mother',
            phone: nigerianPhone(),
            email: guardianEmail(first, 'family'),
          },
        ],
        createdAt: now,
        updatedAt: now,
      })

      if (!isWithdrawn) {
        cls.studentIds.push(studentId)
      }
      studentCounter++
    }
  }
  await db.collection('students').insertMany(students)
  console.log(`Students created: ${students.length} (includes 1 withdrawn)`)

  for (const cls of classes) {
    await db.collection('classes').updateOne(
      { _id: cls._id },
      { $set: { studentIds: cls.studentIds } }
    )
  }

  const activeStudents = students.filter((s) => s.status !== 'WITHDRAWN' || !s.status)

  const oldAttendanceDates = generateSchoolDays(new Date('2026-02-07'), 15)
  const recentAttendanceDates = generateSchoolDays(new Date(), 10)

  const attendanceBatch: Record<string, unknown>[] = []
  for (const student of activeStudents) {
    for (const date of oldAttendanceDates) {
      attendanceBatch.push({
        schoolId: SCHOOL_ID,
        studentId: student._id,
        classId: student.classId,
        date,
        status: pickAttendanceStatus(),
        recordedBy: ADMIN_ID,
        note: '',
        createdAt: now,
        updatedAt: now,
      })
    }
    for (const date of recentAttendanceDates) {
      attendanceBatch.push({
        schoolId: SCHOOL_ID,
        studentId: student._id,
        classId: student.classId,
        date,
        status: pickAttendanceStatus(),
        recordedBy: ADMIN_ID,
        note: '',
        createdAt: now,
        updatedAt: now,
      })
    }
  }
  await db.collection('attendances').insertMany(attendanceBatch)
  console.log(`Attendance records: ${attendanceBatch.length} (10 recent school days + 15 historical)`)

  const gradesBatch: Record<string, unknown>[] = []
  for (const student of activeStudents) {
    const isPrimary = student.level === 'PRIMARY'
    const sSubjects = isPrimary ? primarySubjects : secondarySubjects
    for (const term of TERMS) {
      for (const subject of sSubjects) {
        gradesBatch.push({
          schoolId: SCHOOL_ID,
          studentId: student._id,
          subjectId: subject._id,
          classId: student.classId,
          term,
          academicYear: ACADEMIC_YEAR,
          score: pickScore(),
          maxScore: 100,
          gradedBy: ADMIN_ID,
          createdAt: now,
          updatedAt: now,
        })
      }
    }
  }
  await db.collection('grades').insertMany(gradesBatch)
  console.log(`Grades created: ${gradesBatch.length} (all 3 terms)`)

  const DAYS = [1, 2, 3, 4, 5]
  const PRIMARY_SLOTS = [
    { start: '08:00', end: '08:40' },
    { start: '08:45', end: '09:25' },
    { start: '09:30', end: '10:10' },
    { start: '10:15', end: '10:55' },
  ]
  const SECONDARY_SLOTS = [
    { start: '08:00', end: '08:50' },
    { start: '08:55', end: '09:45' },
    { start: '09:50', end: '10:40' },
    { start: '10:45', end: '11:35' },
  ]

  const timetableBatch: Record<string, unknown>[] = []
  for (let ci = 0; ci < classes.length; ci++) {
    const cls = classes[ci]
    const isPrimary = cls.level === 'PRIMARY'
    const sSubjects = isPrimary ? primarySubjects : secondarySubjects
    const slots = isPrimary ? PRIMARY_SLOTS : SECONDARY_SLOTS
    const teacherId = TEACHER_ASSIGNMENTS[ci].teacherId

    for (const term of TERMS) {
      for (const day of DAYS) {
        for (let si = 0; si < slots.length; si++) {
          const subjectIdx = (ci * DAYS.length * slots.length + (day - 1) * slots.length + si) % sSubjects.length
          timetableBatch.push({
            schoolId: SCHOOL_ID,
            classId: cls._id,
            subjectId: sSubjects[subjectIdx]._id,
            teacherId,
            dayOfWeek: day,
            startTime: slots[si].start,
            endTime: slots[si].end,
            term,
            academicYear: ACADEMIC_YEAR,
            createdAt: now,
            updatedAt: now,
          })
        }
      }
    }
  }
  await db.collection('timetables').insertMany(timetableBatch)
  console.log(`Timetable entries: ${timetableBatch.length} (all 3 terms, Mon-Fri)`)

  const feeStructures: Record<string, unknown>[] = []
  for (const term of TERMS) {
    feeStructures.push(
      { _id: new mongoose.Types.ObjectId(), schoolId: SCHOOL_ID, name: `Tuition (Primary) - ${term}`, amount: 150000, currency: 'NGN', applicableTo: 'CLASS', classId: null, term, academicYear: ACADEMIC_YEAR, isActive: true, createdAt: now, updatedAt: now },
      { _id: new mongoose.Types.ObjectId(), schoolId: SCHOOL_ID, name: `Tuition (Secondary) - ${term}`, amount: 200000, currency: 'NGN', applicableTo: 'CLASS', classId: null, term, academicYear: ACADEMIC_YEAR, isActive: true, createdAt: now, updatedAt: now },
      { _id: new mongoose.Types.ObjectId(), schoolId: SCHOOL_ID, name: `PTA Levy - ${term}`, amount: 10000, currency: 'NGN', applicableTo: 'ALL', classId: null, term, academicYear: ACADEMIC_YEAR, isActive: true, createdAt: now, updatedAt: now },
      { _id: new mongoose.Types.ObjectId(), schoolId: SCHOOL_ID, name: `Examination Fee - ${term}`, amount: 5000, currency: 'NGN', applicableTo: 'ALL', classId: null, term, academicYear: ACADEMIC_YEAR, isActive: true, createdAt: now, updatedAt: now },
    )
  }
  await db.collection('feestructures').insertMany(feeStructures)

  const getTuitionPrimary = (term: string) => feeStructures.find((fs) => (fs.name as string) === `Tuition (Primary) - ${term}`)!._id as mongoose.Types.ObjectId
  const getTuitionSecondary = (term: string) => feeStructures.find((fs) => (fs.name as string) === `Tuition (Secondary) - ${term}`)!._id as mongoose.Types.ObjectId
  const getPtaLevy = (term: string) => feeStructures.find((fs) => (fs.name as string) === `PTA Levy - ${term}`)!._id as mongoose.Types.ObjectId
  const getExamFee = (term: string) => feeStructures.find((fs) => (fs.name as string) === `Examination Fee - ${term}`)!._id as mongoose.Types.ObjectId
  console.log(`Fee structures created: ${feeStructures.length} (all 3 terms)`)

  const invoices: Record<string, unknown>[] = []
  const dueDates: Record<string, Date> = {
    'First Term': new Date('2025-10-15'),
    'Second Term': new Date('2026-02-15'),
    'Third Term': new Date('2026-05-15'),
  }

  for (const student of activeStudents) {
    const isPrimary = student.level === 'PRIMARY'
    for (const term of TERMS) {
      const tuitionId = isPrimary ? getTuitionPrimary(term) : getTuitionSecondary(term)

      invoices.push({
        _id: new mongoose.Types.ObjectId(),
        schoolId: SCHOOL_ID,
        studentId: student._id,
        classId: student.classId,
        feeStructureId: tuitionId,
        description: `Tuition fee (${isPrimary ? 'Primary' : 'Secondary'}) - ${term} ${ACADEMIC_YEAR}`,
        amount: isPrimary ? 150000 : 200000,
        currency: 'NGN',
        dueDate: dueDates[term],
        status: pick(['PAID', 'PAID', 'PARTIAL', 'UNPAID', 'UNPAID'] as const),
        payments: [],
        term,
        academicYear: ACADEMIC_YEAR,
        createdAt: now,
        updatedAt: now,
      })

      invoices.push({
        _id: new mongoose.Types.ObjectId(),
        schoolId: SCHOOL_ID,
        studentId: student._id,
        classId: student.classId,
        feeStructureId: getPtaLevy(term),
        description: `PTA Levy - ${term} ${ACADEMIC_YEAR}`,
        amount: 10000,
        currency: 'NGN',
        dueDate: dueDates[term],
        status: pick(['PAID', 'PAID', 'PAID', 'UNPAID'] as const),
        payments: [],
        term,
        academicYear: ACADEMIC_YEAR,
        createdAt: now,
        updatedAt: now,
      })

      invoices.push({
        _id: new mongoose.Types.ObjectId(),
        schoolId: SCHOOL_ID,
        studentId: student._id,
        classId: student.classId,
        feeStructureId: getExamFee(term),
        description: `Examination Fee - ${term} ${ACADEMIC_YEAR}`,
        amount: 5000,
        currency: 'NGN',
        dueDate: dueDates[term],
        status: pick(['PAID', 'PAID', 'UNPAID'] as const),
        payments: [],
        term,
        academicYear: ACADEMIC_YEAR,
        createdAt: now,
        updatedAt: now,
      })
    }
  }
  await db.collection('fees').insertMany(invoices)
  console.log(`Invoices created: ${invoices.length} (all 3 terms)`)

  const paidInvoices = invoices.filter((inv) => inv.status === 'PAID' || inv.status === 'PARTIAL')
  for (const inv of paidInvoices) {
    const amount = inv.amount as number
    const paidAmount = inv.status === 'PARTIAL' ? Math.round(amount * (pick([0.3, 0.5, 0.7]) as number)) : amount
    const payments = [{
      _id: new mongoose.Types.ObjectId(),
      amount: paidAmount,
      paidAt: new Date('2026-01-25'),
      recordedBy: ADMIN_ID,
    }]

    if (inv.status === 'PARTIAL') {
      payments.push({
        _id: new mongoose.Types.ObjectId(),
        amount: amount - paidAmount,
        paidAt: new Date('2026-02-10'),
        recordedBy: ADMIN_ID,
      })
    }

    const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0)
    const finalStatus = totalPaid >= amount ? 'PAID' : 'PARTIAL'

    await db.collection('fees').updateOne(
      { _id: inv._id as mongoose.Types.ObjectId },
      { $set: { payments, status: finalStatus, updatedAt: now } }
    )
  }
  console.log('Payments recorded on invoices')

  await db.collection('reportcardtemplates').updateOne(
    { schoolId: SCHOOL_ID },
    {
      $set: {
        schoolId: SCHOOL_ID,
        logoUrl: null,
        headerText: 'EduCare International Schools - Report Card',
        footerText: 'EduCare International Schools - Nurturing Excellence Since 2020',
        columnLabels: { subject: 'Subject', score: 'Score', grade: 'Grade', remarks: 'Remarks' },
        showAttendanceSummary: true,
        createdAt: now,
        updatedAt: now,
      },
    },
    { upsert: true }
  )
  console.log('Report card template created')

  const feedbacks = [
    {
      schoolId: SCHOOL_ID,
      userId: TEACHER1_ID,
      userName: 'Funke Adebayo',
      userEmail: 'teacher.primary@educare.edu',
      userRole: 'TEACHER',
      category: 'FEATURE_REQUEST',
      subject: 'Parent SMS notifications',
      message: 'It would be really helpful if parents could receive SMS notifications when their child is marked absent. This would help reduce unexcused absences significantly.',
      status: 'NEW',
      createdAt: new Date('2026-05-20'),
      updatedAt: new Date('2026-05-20'),
    },
    {
      schoolId: SCHOOL_ID,
      userId: TEACHER2_ID,
      userName: 'Emeka Okafor',
      userEmail: 'teacher.jss@educare.edu',
      userRole: 'TEACHER',
      category: 'IMPROVEMENT',
      subject: 'Grade import from Excel',
      message: 'Manually entering grades for 40 students per subject is time-consuming. An Excel import feature would save hours each term.',
      status: 'IN_PROGRESS',
      adminNote: 'Evaluating integration with existing grade sheet format. Will update soon.',
      createdAt: new Date('2026-05-15'),
      updatedAt: new Date('2026-06-01'),
    },
    {
      schoolId: SCHOOL_ID,
      userId: ADMIN_ID,
      userName: 'Chidi Okonkwo',
      userEmail: 'admin@educare.edu',
      userRole: 'ADMIN',
      category: 'BUG',
      subject: 'Dashboard loading slow at peak hours',
      message: 'Between 8-9am the dashboard takes about 5-7 seconds to load. Seems to be related to attendance query volume during morning sign-in.',
      status: 'RESOLVED',
      adminNote: 'Optimized attendance aggregation indexes. Should be under 2s now.',
      resolvedAt: new Date('2026-06-05'),
      resolvedBy: ADMIN_ID,
      createdAt: new Date('2026-05-28'),
      updatedAt: new Date('2026-06-05'),
    },
    {
      schoolId: SCHOOL_ID,
      userId: TEACHER3_ID,
      userName: 'Ngozi Eze',
      userEmail: 'teacher.general@educare.edu',
      userRole: 'TEACHER',
      category: 'FEATURE_REQUEST',
      subject: 'Report card school logo',
      message: 'The report card PDF should include the school logo at the top. Currently it only shows text header.',
      status: 'NEW',
      createdAt: new Date('2026-06-03'),
      updatedAt: new Date('2026-06-03'),
    },
    {
      schoolId: SCHOOL_ID,
      userId: TEACHER1_ID,
      userName: 'Funke Adebayo',
      userEmail: 'teacher.primary@educare.edu',
      userRole: 'TEACHER',
      category: 'OTHER',
      subject: 'Attendance module helpful',
      message: 'The new attendance sheet is much faster than the previous system. The bulk mark-as-present feature saves a lot of time.',
      status: 'NEW',
      createdAt: new Date('2026-06-08'),
      updatedAt: new Date('2026-06-08'),
    },
  ]
  await db.collection('feedbacks').insertMany(feedbacks)
  console.log('Feedback entries created: 5')

  await db.collection('users').updateOne(
    { _id: TEACHER1_ID },
    { $set: { assignedClassIds: classes.filter((_c, i) => [0, 1, 4].includes(i)).map((c) => c._id), assignedSubjectIds: primarySubjects.map((s) => s._id) } }
  )
  await db.collection('users').updateOne(
    { _id: TEACHER2_ID },
    { $set: { assignedClassIds: classes.filter((_c, i) => [6, 7, 8].includes(i)).map((c) => c._id), assignedSubjectIds: secondarySubjects.map((s) => s._id) } }
  )
  await db.collection('users').updateOne(
    { _id: TEACHER3_ID },
    { $set: { assignedClassIds: classes.filter((_c, i) => [2, 3, 5].includes(i)).map((c) => c._id), assignedSubjectIds: primarySubjects.map((s) => s._id) } }
  )
  console.log('Teacher assignments updated')

  const notifications = [
    { schoolId: SCHOOL_ID, recipientId: ADMIN_ID, type: 'WELCOME', title: 'Welcome to EduCare', message: 'Your admin account has been created. You can now manage students, staff, and finances.', isRead: false, createdAt: now, updatedAt: now },
    { schoolId: SCHOOL_ID, recipientId: TEACHER1_ID, type: 'WELCOME', title: 'Welcome to EduCare', message: 'Your teacher account has been created. You are assigned to Primary 1, Primary 2, and Primary 5.', isRead: false, createdAt: now, updatedAt: now },
    { schoolId: SCHOOL_ID, recipientId: TEACHER2_ID, type: 'WELCOME', title: 'Welcome to EduCare', message: 'Your teacher account has been created. You are assigned to JSS 1, JSS 2, and JSS 3.', isRead: false, createdAt: now, updatedAt: now },
    { schoolId: SCHOOL_ID, recipientId: TEACHER3_ID, type: 'WELCOME', title: 'Welcome to EduCare', message: 'Your teacher account has been created. You are assigned to Primary 3, Primary 4, and Primary 6.', isRead: false, createdAt: now, updatedAt: now },
    { schoolId: SCHOOL_ID, recipientId: ADMIN_ID, type: 'STUDENT_ENROLLED', title: 'Students Enrolled', message: '60 students have been enrolled across 9 classes for the 2025/2026 academic year.', isRead: false, createdAt: new Date(now.getTime() - 86400000), updatedAt: new Date(now.getTime() - 86400000) },
    { schoolId: SCHOOL_ID, recipientId: ADMIN_ID, type: 'PAYMENT_RECEIVED', title: 'Bulk Payment Received', message: 'Multiple tuition payments processed for Term 2. Total collected: ₦8,450,000.', isRead: true, readAt: now, createdAt: new Date(now.getTime() - 172800000), updatedAt: new Date(now.getTime() - 172800000) },
    { schoolId: SCHOOL_ID, recipientId: TEACHER1_ID, type: 'GRADE_ENTERED', title: 'Grades Entered', message: 'Grades for English - Primary 2 have been entered for First Term.', isRead: false, createdAt: new Date(now.getTime() - 259200000), updatedAt: new Date(now.getTime() - 259200000) },
  ]
  await db.collection('notifications').insertMany(notifications)
  console.log('Notifications created: 7')

  const pendingEmails = [
    { schoolId: SCHOOL_ID, from: `"EduCare International Schools" <${process.env.EMAIL_FROM_ADDRESS || 'noreply@schoolmanagement.com'}>`, to: ['parent@example.com'], subject: 'Fee Reminder: Tuition payment due', html: '<p>Dear Parent,</p><p>Your child\'s tuition fee for Third Term is due on 15th May 2026. Please make payment at the school bursary or via bank transfer.</p>', text: 'Your child\'s tuition fee for Third Term is due on 15th May 2026.', status: 'PENDING', retryCount: 0, maxRetries: 3, scheduledAt: now, createdAt: now, updatedAt: now },
    { schoolId: SCHOOL_ID, from: `"EduCare International Schools" <${process.env.EMAIL_FROM_ADDRESS || 'noreply@schoolmanagement.com'}>`, to: ['guardian@example.com'], subject: 'Attendance Alert: Low attendance', html: '<p>Dear Guardian,</p><p>Your child has been marked absent for 4 of the last 20 school days (80% attendance). Regular attendance is important for academic success.</p>', text: 'Your child has been marked absent for 4 of the last 20 school days.', status: 'PENDING', retryCount: 1, maxRetries: 3, scheduledAt: new Date(now.getTime() - 3600000), createdAt: new Date(now.getTime() - 86400000), updatedAt: now },
    { schoolId: SCHOOL_ID, from: `"EduCare International Schools" <${process.env.EMAIL_FROM_ADDRESS || 'noreply@schoolmanagement.com'}>`, to: ['teacher.primary@educare.edu'], subject: 'Upcoming Class: Mathematics', html: '<p>Dear Funke,</p><p>Your Mathematics lesson for Primary 4 starts at 08:00 tomorrow.</p>', text: 'Your Mathematics lesson for Primary 4 starts at 08:00 tomorrow.', status: 'PENDING', retryCount: 0, maxRetries: 3, scheduledAt: new Date(now.getTime() + 43200000), createdAt: now, updatedAt: now },
  ]
  await db.collection('emailqueues').insertMany(pendingEmails)
  console.log('Email queue entries created: 3')

  console.log('\n=== SEED COMPLETE ===')
  console.log(`School: EduCare International Schools (educare)`)
  console.log(`Admin: admin@educare.edu / Admin@123`)
  console.log(`Teachers: teacher.primary@educare.edu, teacher.jss@educare.edu, teacher.general@educare.edu / Teacher@123`)
  console.log(`Students: ${students.length} (1 withdrawn)`)
  console.log(`Attendance: ${attendanceBatch.length} (25 school days)`)
  console.log(`Grades: ${gradesBatch.length} (3 terms)`)
  console.log(`Timetable: ${timetableBatch.length} (3 terms, Mon-Fri)`)
  console.log(`Invoices: ${invoices.length} (3 terms)`)
  console.log(`Notifications: ${notifications.length}`)
  console.log(`Pending emails: ${pendingEmails.length}`)

  await mongoose.disconnect()
  console.log('Done.')
}

seed().catch((err) => {
  console.error('Seed failed:', err)
  process.exit(1)
})
