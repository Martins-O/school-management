/**
 * export-tenant.ts — Export all data for a single school (tenant) to JSON.
 *
 * Usage:
 *   npx tsx --env-file .env.local scripts/export-tenant.ts <schoolId> [outDir]
 *
 * Requires MONGODB_URI. Writes one JSON file per collection under outDir.
 */
import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';

const TENANT_COLLECTIONS = [
  'students', 'classes', 'subjects', 'grades', 'attendance', 'attendances',
  'timetables', 'fees', 'feestructures', 'notifications', 'termremarks',
];

async function main() {
  const schoolId = process.argv[2];
  const outDir = process.argv[3] || './exports';
  if (!schoolId) {
    console.error('Usage: export-tenant.ts <schoolId> [outDir]');
    process.exit(1);
  }
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('MONGODB_URI not set');
    process.exit(1);
  }
  await mongoose.connect(uri);
  const dir = path.join(outDir, schoolId);
  fs.mkdirSync(dir, { recursive: true });
  const oid = new mongoose.Types.ObjectId(schoolId);
  for (const col of TENANT_COLLECTIONS) {
    try {
      const docs = await mongoose.connection.collection(col).find({ schoolId: oid }).toArray();
      fs.writeFileSync(path.join(dir, `${col}.json`), JSON.stringify(docs, null, 2));
      console.log(`${col}: ${docs.length} docs`);
    } catch (e) {
      console.warn(`${col}: skipped (${(e as Error).message})`);
    }
  }
  // school record itself
  const school = await mongoose.connection.collection('schools').findOne({ _id: oid });
  if (school) {
    fs.writeFileSync(path.join(dir, 'school.json'), JSON.stringify(school, null, 2));
    console.log('school: 1 doc');
  }
  await mongoose.disconnect();
  console.log('Export complete:', dir);
}

main().catch((e) => { console.error(e); process.exit(1); });