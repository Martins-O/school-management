import mongoose from 'mongoose'

const MONGODB_URI = process.env.MONGODB_URI ?? 'mongodb://localhost:27017/school-management'

async function main() {
  await mongoose.connect(MONGODB_URI)
  const db = mongoose.connection.db!
  const school = await db.collection('schools').findOne({ slug: 'brightfuture' })
  if (!school) throw new Error('brightfuture school not found')
  const SCHOOL_ID = school._id
  const ACADEMIC_YEAR = school.academicYearConfig?.currentYear ?? '2025/2026'
  const TERMS = (school.academicYearConfig?.terms ?? []).map((t: { name: string }) => t.name)
  if (TERMS.length === 0) TERMS.push('Term 1', 'Term 2', 'Term 3')

  console.log('School:', school.name, SCHOOL_ID.toString())

  // --- Subjects: create missing ones by code ---
  const desiredSubjects = [
    { name: 'English', code: 'ENG-P', level: 'PRIMARY' },
    { name: 'Science', code: 'SCI-P', level: 'PRIMARY' },
    { name: 'Social Studies', code: 'SOC-P', level: 'PRIMARY' },
    { name: 'English', code: 'ENG-S', level: 'SECONDARY' },
    { name: 'Mathematics', code: 'MATH-S', level: 'SECONDARY' },
    { name: 'Science', code: 'SCI-S', level: 'SECONDARY' },
    { name: 'History', code: 'HIS-S', level: 'SECONDARY' },
    { name: 'French', code: 'FR-S', level: 'SECONDARY' },
  ]

  for (const s of desiredSubjects) {
    const existing = await db.collection('subjects').findOne({ schoolId: SCHOOL_ID, code: s.code })
    if (!existing) {
      await db.collection('subjects').insertOne({
        _id: new mongoose.Types.ObjectId(),
        schoolId: SCHOOL_ID,
        name: s.name,
        code: s.code,
        level: s.level,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      console.log('Created subject:', s.code)
    }
  }

  const allSubjects = await db.collection('subjects').find({ schoolId: SCHOOL_ID, isActive: true }).toArray()
  const primarySubjects = allSubjects.filter((s) => s.level === 'PRIMARY')
  const secondarySubjects = allSubjects.filter((s) => s.level === 'SECONDARY')
  console.log('Primary subjects:', primarySubjects.map((s) => s.code).join(', '))
  console.log('Secondary subjects:', secondarySubjects.map((s) => s.code).join(', '))

  // --- Teachers ---
  const teachers = await db.collection('users').find({ schoolId: SCHOOL_ID, role: 'TEACHER', isActive: true }).toArray()
  console.log('Teachers:', teachers.length)

  // --- Classes ---
  const classes = await db.collection('classes').find({ schoolId: SCHOOL_ID }).toArray()
  console.log('Classes:', classes.length)

  // Assign teachers to classes cyclically
  for (let i = 0; i < classes.length; i++) {
    const teacher = teachers[i % teachers.length]
    const cls = classes[i]
    await db.collection('classes').updateOne({ _id: cls._id }, { $set: { teacherId: teacher._id } })
    cls.teacherId = teacher._id
    // update teacher assigned classes/subjects
    const levelSubjects = cls.level === 'PRIMARY' ? primarySubjects : secondarySubjects
    await db.collection('users').updateOne(
      { _id: teacher._id },
      {
        $addToSet: {
          assignedClassIds: cls._id,
          assignedSubjectIds: { $each: levelSubjects.map((s) => s._id) },
        },
      }
    )
  }

  // --- Clear existing timetables for brightfuture ---
  const del = await db.collection('timetables').deleteMany({ schoolId: SCHOOL_ID })
  console.log('Cleared timetables:', del.deletedCount)

  // --- Seed timetable ---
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

  const batch: Record<string, unknown>[] = []
  const now = new Date()
  for (const cls of classes) {
    const isPrimary = cls.level === 'PRIMARY'
    const sSubjects = isPrimary ? primarySubjects : secondarySubjects
    if (sSubjects.length === 0) continue
    const slots = isPrimary ? PRIMARY_SLOTS : SECONDARY_SLOTS
    const teacherId = cls.teacherId
    for (const term of TERMS) {
      for (const day of DAYS) {
        for (let si = 0; si < slots.length; si++) {
          const subjectIdx = (classes.indexOf(cls) * DAYS.length * slots.length + (day - 1) * slots.length + si) % sSubjects.length
          batch.push({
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

  if (batch.length > 0) {
    await db.collection('timetables').insertMany(batch)
  }
  console.log(`Timetable entries: ${batch.length} (all ${TERMS.length} terms, Mon-Fri)`)

  await mongoose.disconnect()
  console.log('Done.')
}

main().catch((err) => {
  console.error('Seed failed:', err)
  process.exit(1)
})
