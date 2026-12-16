import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not configured");
}

const adapter = new PrismaPg({
  connectionString,
});

const prisma = new PrismaClient({
  adapter,
});

const PASSWORD_SALT_ROUNDS = 12;

async function main() {
  const email = (
    process.env.ADMIN_SEED_EMAIL ?? "admin@example.com"
  )
    .trim()
    .toLowerCase();

  const password = process.env.ADMIN_SEED_PASSWORD;

  if (!password) {
    throw new Error(
      "ADMIN_SEED_PASSWORD is required to seed the development admin",
    );
  }

  if (password.length < 8) {
    throw new Error(
      "ADMIN_SEED_PASSWORD must be at least 8 characters",
    );
  }

  const passwordHash = await bcrypt.hash(
    password,
    PASSWORD_SALT_ROUNDS,
  );

  const admin = await prisma.admin.upsert({
    where: {
      email,
    },
    update: {
      passwordHash,
      name: process.env.ADMIN_SEED_NAME ?? "Admin",
      role: "FOUNDER",
      isActive: true,
    },
    create: {
      email,
      passwordHash,
      name: process.env.ADMIN_SEED_NAME ?? "Admin",
      role: "FOUNDER",
      isActive: true,
    },
  });

  console.log(`Development admin ready: ${admin.email}`);

  const firmContact = await prisma.firmContact.upsert({
    where: {
      id: "default",
    },
    update: {},
    create: {
      id: "default",
      contactPersonName: "Sample Representative",
      phone: "+91 90000 00000",
      email: "contact@example.com",
      address: "123 Sample Street, Suite 100\nSample City, 000000",
      googleMapsUrl: null,
      whatsappUrl: "https://wa.me/919000000000",
    },
  });

  console.log(`Firm contact initialized: ${firmContact.contactPersonName} (${firmContact.phone})`);

  const firmProfile = await prisma.firmProfile.upsert({
    where: {
      id: "default",
    },
    update: {},
    create: {
      id: "default",
      founderName: "Sample Founder",
      founderTitle: "Founder of Radhe",
      founderExperience: "Real Estate Advisory",
      founderBio: "Sample biography highlighting property advisory experience and transparent, client-focused guidance.",
      founderImageMediaId: null,
      companyDescription: "Radhe is a real-estate discovery and advisory platform showcasing residential developments.",
    },
  });

  console.log(`Firm profile initialized: ${firmProfile.founderName} - ${firmProfile.founderTitle}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });