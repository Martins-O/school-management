import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import mongoose from 'mongoose';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { seedSchool, seedClass, seedStudent, insertDocuments } from '@/tests/helpers/seed';
// Importing the model registers it with Mongoose so createIndexes() can build
// the real constraints under test.
import Student from '@/lib/models/Student';

/**
 * DATA-01: `Student.studentNumber` was declared with a bare `unique: true`,
 * which produces a GLOBAL unique index, while the generator
 * (`Counter` scoped to { schoolId, prefix }) is per-school.
 *
 * Two schools using the default "STU" prefix would both be issued
 * "STU-2026-0001", so the second insert failed with E11000 — meaning one
 * tenant could deny student enrolment to another. AGENTS.md §6 specifies the
 * number is "unique per school".
 *
 * These tests build the real indexes, which `connectTestDb` does not do.
 */
describe('Student.studentNumber — per-school uniqueness (DATA-01)', () => {
  let schoolA: ReturnType<typeof seedSchool>;
  let schoolB: ReturnType<typeof seedSchool>;
  let classA: ReturnType<typeof seedClass>;
  let classB: ReturnType<typeof seedClass>;

  const StudentModel = () => Student;

/**
 * Seed helpers produce plain documents shaped for raw-driver inserts (ObjectId
 * ids, optional phone fields). Mongoose's model typing expects strings on
 * ObjectId paths, so narrow here rather than loosening the model's types.
 */
type CreateArg = Parameters<typeof Student.create>[0];
const asDoc = (s: unknown) => s as unknown as CreateArg;

  beforeAll(async () => {
    await startMemoryServer();
    await connectTestDb();
  });

  afterAll(async () => {
    await stopMemoryServer();
  });

  beforeEach(async () => {
    await clearTestDb();

    schoolA = seedSchool({ slug: 'school-a', name: 'School A' });
    schoolB = seedSchool({ slug: 'school-b', name: 'School B' });
    await insertDocuments('schools', [schoolA, schoolB]);

    classA = seedClass(schoolA._id, { name: 'Class A1' });
    classB = seedClass(schoolB._id, { name: 'Class B1' });
    await insertDocuments('classes', [classA, classB]);

    // Force index creation so the constraints under test actually exist.
    const model = StudentModel();
    await model.createIndexes();
  });

  it('allows two different schools to issue the same student number', async () => {
    const model = StudentModel();

    const a = seedStudent(schoolA._id, classA._id, {
      firstName: 'Alice',
      studentNumber: 'STU-2026-0001',
    });
    const b = seedStudent(schoolB._id, classB._id, {
      firstName: 'Bob',
      studentNumber: 'STU-2026-0001',
    });

    await model.create([asDoc(a), asDoc(b)]);

    const stored = await mongoose.connection.collection('students').find({}).toArray();
    expect(stored).toHaveLength(2);

    const numbers = stored.map((s) => s.studentNumber).sort();
    expect(numbers).toEqual(['STU-2026-0001', 'STU-2026-0001']);
  });

  it('still rejects a duplicate student number within the same school', async () => {
    const model = StudentModel();

    await model.create(
      asDoc(
        seedStudent(schoolA._id, classA._id, {
          firstName: 'Alice',
          studentNumber: 'STU-2026-0001',
        })
      )
    );

    await expect(
      model.create(
        asDoc(
          seedStudent(schoolA._id, classA._id, {
            firstName: 'Alan',
            studentNumber: 'STU-2026-0001',
          })
        )
      )
    ).rejects.toThrow(/E11000|duplicate key/i);
  });

  it('allows many students in one school to have distinct numbers', async () => {
    const model = StudentModel();

    await model.create([
      asDoc(seedStudent(schoolA._id, classA._id, { firstName: 'A', studentNumber: 'STU-2026-0001' })),
      asDoc(seedStudent(schoolA._id, classA._id, { firstName: 'B', studentNumber: 'STU-2026-0002' })),
      asDoc(seedStudent(schoolA._id, classA._id, { firstName: 'C', studentNumber: 'STU-2026-0003' })),
    ]);

    const stored = await mongoose.connection.collection('students').find({}).toArray();
    expect(stored).toHaveLength(3);
  });

  it('permits students with no student number assigned', async () => {
    const model = StudentModel();

    // The index is sparse: legacy records without a number must still insert.
    await model.create([
      asDoc(seedStudent(schoolA._id, classA._id, { firstName: 'NoNumberA' })),
      asDoc(seedStudent(schoolA._id, classA._id, { firstName: 'NoNumberB' })),
    ]);

    const stored = await mongoose.connection.collection('students').find({}).toArray();
    expect(stored).toHaveLength(2);
  });
});