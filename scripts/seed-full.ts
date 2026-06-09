import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'

const MONGODB_URI = process.env.MONGODB_URI ?? 'mongodb://localhost:27017/school-management'
const SALT_ROUNDS = 12

async function seed() {
  await mongoose.connect(MONGODB_URI)
  console.log('Connected to MongoDB')

  const db = mongoose.connection.db!

  let SCHOOL_ID: mongoose.Types.ObjectId
  const ACADEMIC_YEAR = '2025/2026'
  const CURRENT_TERM = 'First Term'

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
    const collections = ['users', 'students', 'classes', 'subjects', 'attendances', 'grades', 'timetables', 'feestructures', 'fees', 'reportcardtemplates', 'refreshTokens']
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

  const users = [
    { _id: ADMIN_ID, schoolId: SCHOOL_ID, firstName: 'Chidi', lastName: 'Okonkwo', email: 'admin@educare.edu', passwordHash: adminHash, role: 'ADMIN', assignedClassIds: [], assignedSubjectIds: [], isActive: true, createdAt: now, updatedAt: now },
    { _id: TEACHER1_ID, schoolId: SCHOOL_ID, firstName: 'Funke', lastName: 'Adebayo', email: 'teacher.primary@educare.edu', passwordHash: teacherHash, role: 'TEACHER', assignedClassIds: [], assignedSubjectIds: [], isActive: true, createdAt: now, updatedAt: now },
    { _id: TEACHER2_ID, schoolId: SCHOOL_ID, firstName: 'Emeka', lastName: 'Okafor', email: 'teacher.jss@educare.edu', passwordHash: teacherHash, role: 'TEACHER', assignedClassIds: [], assignedSubjectIds: [], isActive: true, createdAt: now, updatedAt: now },
    { _id: TEACHER3_ID, schoolId: SCHOOL_ID, firstName: 'Ngozi', lastName: 'Eze', email: 'teacher.general@educare.edu', passwordHash: teacherHash, role: 'TEACHER', assignedClassIds: [], assignedSubjectIds: [], isActive: true, createdAt: now, updatedAt: now },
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
    { _id: new mongoose.Types.ObjectId(), schoolId: SCHOOL_ID, name: 'ICT', code: 'ICT-S', level: 'SECONDARY', isActive: true, createdAt: now, updatedAt: now },
  ]
  await db.collection('subjects').insertMany(subjects)
  const primarySubjects = subjects.filter((s) => s.level === 'PRIMARY')
  const secondarySubjects = subjects.filter((s) => s.level === 'SECONDARY')
  console.log('Subjects created')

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
    'Ogunlade', 'Ibrahim', 'Bello', 'Aliyu', 'Okafor', 'Udeh',
    'Adebisi', 'Nnadi', 'Okoro', 'Bakare', 'Ike', 'Pan',
    'Johnson', 'Williams', 'Brown', 'Taylor', 'James', 'Roe',
  ]
  const GUARDIAN_RELATIONSHIPS = ['Father', 'Mother', 'Guardian'] as const
  const NIGERIAN_PREFIXES = ['0803', '0806', '0703', '0814', '0903', '0805', '0706', '0818']

  function randomInt(min: number, max: number) { return Math.floor(Math.random() * (max - min + 1)) + min }

  function pick<T>(arr: readonly T[]): T { return arr[Math.floor(Math.random() * arr.length)] }

  function nigerianPhone() { return pick(NIGERIAN_PREFIXES) + String(randomInt(1000000, 9999999)) }

  function generateDOB(level: string): Date {
    const year = level === 'PRIMARY' ? randomInt(2013, 2019) : randomInt(2007, 2011)
    return new Date(randomInt(1, 12), randomInt(0, 11), randomInt(1, 28))
  }

  function guardianEmail(name: string, lastName: string) {
    return `${name.toLowerCase()}.${lastName.toLowerCase()}@gmail.com`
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
        status: 'ACTIVE',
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

      cls.studentIds.push(studentId)
      studentCounter++
    }
  }
  await db.collection('students').insertMany(students)

  for (const cls of classes) {
    await db.collection('classes').updateOne(
      { _id: cls._id },
      { $set: { studentIds: cls.studentIds } }
    )
  }
  console.log(`Students created: ${students.length}`)

  const attendanceDates: Date[] = []
  const d = new Date('2026-01-20')
  while (attendanceDates.length < 15) {
    const day = d.getDay()
    if (day !== 0 && day !== 6) attendanceDates.push(new Date(d))
    d.setDate(d.getDate() - 1)
  }
  attendanceDates.reverse()

  const attendanceBatch: Record<string, unknown>[] = []
  for (const student of students) {
    for (const date of attendanceDates) {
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
  console.log(`Attendance records: ${attendanceBatch.length}`)

  const gradesBatch: Record<string, unknown>[] = []
  for (const student of students) {
    const isPrimary = student.level === 'PRIMARY'
    const sSubjects = isPrimary ? primarySubjects : secondarySubjects
    for (const subject of sSubjects) {
      gradesBatch.push({
        schoolId: SCHOOL_ID,
        studentId: student._id,
        subjectId: subject._id,
        classId: student.classId,
        term: CURRENT_TERM,
        academicYear: ACADEMIC_YEAR,
        score: pickScore(),
        maxScore: 100,
        gradedBy: ADMIN_ID,
        createdAt: now,
        updatedAt: now,
      })
    }
  }
  await db.collection('grades').insertMany(gradesBatch)
  console.log(`Grades created: ${gradesBatch.length}`)

  const DAYS = [1, 2, 3, 4]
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
          term: CURRENT_TERM,
          academicYear: ACADEMIC_YEAR,
          createdAt: now,
          updatedAt: now,
        })
      }
    }
  }
  await db.collection('timetables').insertMany(timetableBatch)
  console.log(`Timetable entries: ${timetableBatch.length}`)

  const feeStructures = [
    { _id: new mongoose.Types.ObjectId(), schoolId: SCHOOL_ID, name: 'Tuition (Primary)', amount: 150000, currency: 'NGN', applicableTo: 'CLASS', classId: null, term: CURRENT_TERM, academicYear: ACADEMIC_YEAR, isActive: true, createdAt: now, updatedAt: now },
    { _id: new mongoose.Types.ObjectId(), schoolId: SCHOOL_ID, name: 'Tuition (Secondary)', amount: 200000, currency: 'NGN', applicableTo: 'CLASS', classId: null, term: CURRENT_TERM, academicYear: ACADEMIC_YEAR, isActive: true, createdAt: now, updatedAt: now },
    { _id: new mongoose.Types.ObjectId(), schoolId: SCHOOL_ID, name: 'PTA Levy', amount: 10000, currency: 'NGN', applicableTo: 'ALL', classId: null, term: CURRENT_TERM, academicYear: ACADEMIC_YEAR, isActive: true, createdAt: now, updatedAt: now },
    { _id: new mongoose.Types.ObjectId(), schoolId: SCHOOL_ID, name: 'Examination Fee', amount: 5000, currency: 'NGN', applicableTo: 'ALL', classId: null, term: CURRENT_TERM, academicYear: ACADEMIC_YEAR, isActive: true, createdAt: now, updatedAt: now },
  ]
  await db.collection('feestructures').insertMany(feeStructures)

  const tuitionPrimaryId = feeStructures[0]._id
  const tuitionSecondaryId = feeStructures[1]._id
  const ptaLevyId = feeStructures[2]._id
  const examFeeId = feeStructures[3]._id
  console.log('Fee structures created: 4')

  const invoices: Record<string, unknown>[] = []
  const dueDate = new Date('2026-02-15')

  for (const student of students) {
    const isPrimary = student.level === 'PRIMARY'
    const tuitionId = isPrimary ? tuitionPrimaryId : tuitionSecondaryId

    const tuitionInvoice = {
      _id: new mongoose.Types.ObjectId(),
      schoolId: SCHOOL_ID,
      studentId: student._id,
      classId: student.classId,
      feeStructureId: tuitionId,
      description: `Tuition fee (${isPrimary ? 'Primary' : 'Secondary'}) - ${CURRENT_TERM} ${ACADEMIC_YEAR}`,
      amount: isPrimary ? 150000 : 200000,
      currency: 'NGN',
      dueDate,
      status: pick(['PAID', 'PAID', 'PARTIAL', 'UNPAID', 'UNPAID'] as const),
      payments: [],
      term: CURRENT_TERM,
      academicYear: ACADEMIC_YEAR,
      createdAt: now,
      updatedAt: now,
    }
    invoices.push(tuitionInvoice)

    const ptaInvoice = {
      _id: new mongoose.Types.ObjectId(),
      schoolId: SCHOOL_ID,
      studentId: student._id,
      classId: student.classId,
      feeStructureId: ptaLevyId,
      description: `PTA Levy - ${CURRENT_TERM} ${ACADEMIC_YEAR}`,
      amount: 10000,
      currency: 'NGN',
      dueDate,
      status: pick(['PAID', 'PAID', 'PAID', 'UNPAID'] as const),
      payments: [],
      term: CURRENT_TERM,
      academicYear: ACADEMIC_YEAR,
      createdAt: now,
      updatedAt: now,
    }
    invoices.push(ptaInvoice)

    const examInvoice = {
      _id: new mongoose.Types.ObjectId(),
      schoolId: SCHOOL_ID,
      studentId: student._id,
      classId: student.classId,
      feeStructureId: examFeeId,
      description: `Examination Fee - ${CURRENT_TERM} ${ACADEMIC_YEAR}`,
      amount: 5000,
      currency: 'NGN',
      dueDate,
      status: pick(['PAID', 'PAID', 'UNPAID'] as const),
      payments: [],
      term: CURRENT_TERM,
      academicYear: ACADEMIC_YEAR,
      createdAt: now,
      updatedAt: now,
    }
    invoices.push(examInvoice)
  }
  await db.collection('fees').insertMany(invoices)
  console.log(`Invoices created: ${invoices.length}`)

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

  await db.collection('users').updateOne(
    { _id: TEACHER1_ID },
    { $set: { assignedClassIds: classes.filter((c, i) => [0, 1, 4].includes(i)).map((c) => c._id), assignedSubjectIds: primarySubjects.map((s) => s._id) } }
  )
  await db.collection('users').updateOne(
    { _id: TEACHER2_ID },
    { $set: { assignedClassIds: classes.filter((c, i) => [6, 7, 8].includes(i)).map((c) => c._id), assignedSubjectIds: secondarySubjects.map((s) => s._id) } }
  )
  await db.collection('users').updateOne(
    { _id: TEACHER3_ID },
    { $set: { assignedClassIds: classes.filter((c, i) => [2, 3, 5].includes(i)).map((c) => c._id), assignedSubjectIds: primarySubjects.map((s) => s._id) } }
  )
  console.log('Teacher assignments updated')

  console.log('\n=== SEED COMPLETE ===')
  console.log(`School: EduCare International Schools (educare)`)
  console.log(`Admin: admin@educare.edu / Admin@123`)
  console.log(`Teachers: teacher.primary@educare.edu, teacher.jss@educare.edu, teacher.general@educare.edu / Teacher@123`)
  console.log(`Students: ${students.length}`)
  console.log(`Attendance: ${attendanceBatch.length}`)
  console.log(`Grades: ${gradesBatch.length}`)
  console.log(`Timetable: ${timetableBatch.length}`)
  console.log(`Invoices: ${invoices.length}`)

  await mongoose.disconnect()
  console.log('Done.')
}

seed().catch((err) => {
  console.error('Seed failed:', err)
  process.exit(1)
})
