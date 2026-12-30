import "dotenv/config";
import sequelize from "../config/database.js";
import { User } from "../models/index.js";

const seedAdmin = async () => {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 10) {
    throw new Error(
      "Set ADMIN_EMAIL and ADMIN_PASSWORD (10+ characters) in .env",
    );
  }

  const email = ADMIN_EMAIL.trim().toLowerCase();
  // paranoid: false se delete kiye hue users bhi check hote hain
  const existing = await User.findOne({ where: { email }, paranoid: false });

  if (existing) {
    console.log(
      `User already exists with role: ${existing.role}. No changes made.`,
    );
    return;
  }

  await User.create({
    name: "Admin",
    email,
    password: ADMIN_PASSWORD, // model khud hash karega
    role: "admin",
    isEmailVerified: true,
  });
  console.log("Admin created.");
};

try {
  await seedAdmin();
} catch (error) {
  console.error("Seeding failed:", error.message);
  process.exitCode = 1;
} finally {
  await sequelize.close();
}
