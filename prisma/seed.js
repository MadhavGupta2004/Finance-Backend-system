import { PrismaClient, UserRole, EntryType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const count = await prisma.user.count();
  if (count > 0) {
    console.log("Database already seeded, skipping.");
    return;
  }

  const hash = (p) => bcrypt.hashSync(p, 10);

  const admin = await prisma.user.create({
    data: {
      email: "admin@zorvyn.demo",
      fullName: "Admin User",
      role: UserRole.ADMIN,
      isActive: true,
      password: hash("Admin123!"),
    },
  });

  await prisma.user.createMany({
    data: [
      {
        email: "analyst@zorvyn.demo",
        fullName: "Analyst User",
        role: UserRole.ANALYST,
        isActive: true,
        password: hash("Analyst123!"),
      },
      {
        email: "viewer@zorvyn.demo",
        fullName: "Viewer User",
        role: UserRole.VIEWER,
        isActive: true,
        password: hash("Viewer123!"),
      },
    ],
  });

  const today = new Date();
  const firstOfThisMonth = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
  const firstOfPrevMonth = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 1, 1));

  const rows = [
    { amount: 1200, type: EntryType.INCOME, category: "Salary", occurredOn: firstOfThisMonth, description: "Monthly salary" },
    { amount: 350.5, type: EntryType.EXPENSE, category: "Food", occurredOn: new Date(today.getTime() - 2 * 86400000), description: "Groceries" },
    { amount: 89.99, type: EntryType.EXPENSE, category: "Transport", occurredOn: new Date(today.getTime() - 3 * 86400000), description: "Fuel" },
    { amount: 200, type: EntryType.INCOME, category: "Freelance", occurredOn: new Date(today.getTime() - 5 * 86400000), description: "Side project" },
    { amount: 45, type: EntryType.EXPENSE, category: "Food", occurredOn: new Date(today.getTime() - 7 * 86400000), description: "Dining out" },
    { amount: 1200, type: EntryType.INCOME, category: "Salary", occurredOn: firstOfPrevMonth, description: "Previous month" },
    { amount: 500, type: EntryType.EXPENSE, category: "Housing", occurredOn: new Date(today.getTime() - 10 * 86400000), description: "Rent share" },
  ];

  for (const r of rows) {
    await prisma.financialRecord.create({
      data: {
        ...r,
        createdById: admin.id,
      },
    });
  }

  console.log("Seeded demo users and financial records.");
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
