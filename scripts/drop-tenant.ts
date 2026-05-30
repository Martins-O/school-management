import mongoose from 'mongoose';
import readline from 'readline';

const ALL_COLLECTIONS = [
  'users', 'students', 'classes', 'subjects', 'timetables',
  'attendances', 'grades', 'feestructures', 'fees', 'reportcardtemplates',
] as const;

function getConfirmation(schoolId: string): Promise<boolean> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(
      `\x1b[31m⚠  DANGER ZONE ⚠\x1b[0m\n` +
      `This will delete ALL data for schoolId: \x1b[33m${schoolId}\x1b[0m\n` +
      `Type \x1b[33mDELETE TENANT ${schoolId}\x1b[0m to confirm: `,
      (answer) => {
        rl.close();
        resolve(answer.trim() === `DELETE TENANT ${schoolId}`);
      }
    );
  });
}

async function dropTenant() {
  const schoolId = process.argv[2];

  if (!schoolId) {
    console.error('Usage: tsx --env-file .env.local scripts/drop-tenant.ts <schoolId>');
    console.error('  <schoolId> — MongoDB ObjectId of the school to delete');
    process.exit(1);
  }

  if (!/^[a-f0-9]{24}$/i.test(schoolId)) {
    console.error('Error: schoolId must be a valid 24-character MongoDB ObjectId');
    process.exit(1);
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('MONGODB_URI is not set in environment');
    console.error('Run with: tsx --env-file .env.local scripts/drop-tenant.ts <schoolId>');
    process.exit(1);
  }

  await mongoose.connect(uri);
  const db = mongoose.connection.db!;

  const school = await db.collection('schools').findOne({ _id: new mongoose.Types.ObjectId(schoolId) });
  if (!school) {
    console.error(`No school found with ID: ${schoolId}`);
    await mongoose.disconnect();
    process.exit(1);
  }

  console.log(`School found: ${school.name} (slug: ${school.slug})`);

  const confirmed = await getConfirmation(schoolId);
  if (!confirmed) {
    console.log('Confirmation failed. Aborting.');
    await mongoose.disconnect();
    process.exit(0);
  }

  console.log('\nDeleting tenant data...');
  let totalDeleted = 0;
  const counts: Record<string, number> = {};

  for (const col of ALL_COLLECTIONS) {
    const result = await db.collection(col).deleteMany({ schoolId });
    counts[col] = result.deletedCount || 0;
    totalDeleted += counts[col];
    console.log(`  ${col}: ${counts[col]} documents deleted`);
  }

  await db.collection('schools').deleteOne({ _id: new mongoose.Types.ObjectId(schoolId) });
  console.log(`  schools: 1 document deleted`);
  totalDeleted += 1;

  console.log(`\nTotal: ${totalDeleted} documents removed from ${ALL_COLLECTIONS.length + 1} collections.`);

  await mongoose.disconnect();
}

dropTenant().catch((err) => {
  console.error('Drop failed:', err);
  process.exit(1);
});
