/* eslint-disable no-console */
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  const databaseUrl = process.env.DATABASE_URL || "";
  if (
    !databaseUrl ||
    databaseUrl.includes("YOUR_DB_PASSWORD") ||
    databaseUrl.includes("YOUR_SUPABASE_DB_PASSWORD") ||
    databaseUrl.includes("YOUR_PROJECT_REF")
  ) {
    throw new Error("DATABASE_URL is not configured. Set real Supabase DB password and project ref in .env.");
  }

  const email = process.env.ADMIN_EMAIL || "admingym@gmail.com";
  const password = process.env.ADMIN_PASSWORD || "admingym";
  const fullName = process.env.ADMIN_NAME || "Admin Gym";

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.user.upsert({
    where: { email },
    update: {
      fullName,
      passwordHash,
      role: "ADMIN",
    },
    create: {
      fullName,
      email,
      passwordHash,
      role: "ADMIN",
    },
    select: {
      id: true,
      email: true,
      role: true,
    },
  });

  console.log("Admin user ready:", user);
}

main()
  .catch((error) => {
    console.error("Failed to seed admin user.");
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
