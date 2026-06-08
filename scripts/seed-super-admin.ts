import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const MONGODB_URI = process.env.MONGODB_URI ?? 'mongodb://localhost:27017/school-management';
const SUPER_ADMIN_EMAIL = process.env.SUPER_ADMIN_EMAIL ?? 'superadmin@system.edu';
const SUPER_ADMIN_PASSWORD = process.env.SUPER_ADMIN_PASSWORD ?? 'Super@123';
const SUPER_ADMIN_NAME = process.env.SUPER_ADMIN_NAME ?? 'System Administrator';

const SALT_ROUNDS = 12;

async function seed() {
  await mongoose.connect(MONGODB_URI);

  const SystemAdmin = mongoose.models.SystemAdmin || mongoose.model('SystemAdmin', new mongoose.Schema({
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String, required: true },
    name: { type: String, required: true },
    isActive: { type: Boolean, default: true },
  }, { timestamps: true }));

  const passwordHash = await bcrypt.hash(SUPER_ADMIN_PASSWORD, SALT_ROUNDS);

  const existing = await SystemAdmin.findOne({ email: SUPER_ADMIN_EMAIL });
  if (existing) {
    existing.passwordHash = passwordHash;
    existing.name = SUPER_ADMIN_NAME;
    existing.isActive = true;
    await existing.save();
    console.log(`Super admin updated: ${SUPER_ADMIN_EMAIL}`);
  } else {
    await SystemAdmin.create({
      email: SUPER_ADMIN_EMAIL,
      passwordHash,
      name: SUPER_ADMIN_NAME,
      isActive: true,
    });
    console.log(`Super admin created: ${SUPER_ADMIN_EMAIL}`);
  }

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
