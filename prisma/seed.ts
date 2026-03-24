import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Create admin users
  const hashedPassword = await bcrypt.hash('ChangeMe123!', 10);

  const alan = await prisma.user.upsert({
    where: { email: 'alan@themortgageexpert.com' },
    update: {},
    create: {
      email: 'alan@themortgageexpert.com',
      password: hashedPassword,
      role: 'ADMIN',
      name: 'Alan Blood',
      phone: '801.706.2802',
    },
  });
  console.log('Created admin user:', alan.email);

  const james = await prisma.user.upsert({
    where: { email: 'james@cfghomeloans.com' },
    update: {},
    create: {
      email: 'james@cfghomeloans.com',
      password: hashedPassword,
      role: 'ADMIN',
      name: 'James Blood',
    },
  });
  console.log('Created admin user:', james.email);

  // Create sample loan
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 90);

  const sampleLoan = await prisma.loan.upsert({
    where: { ariveId: 'SAMPLE-001' },
    update: {},
    create: {
      ariveId: 'SAMPLE-001',
      borrowerFirst: 'John',
      borrowerLast: 'Smith',
      coBorrowerFirst: 'Mary',
      coBorrowerLast: 'Smith',
      loanType: 'Conventional',
      approvalTier: 'Pre-Underwritten Approved',
      creditScoreDisplay: '770',
      salesPrice: 450000,
      loanAmount: 360000,
      downPaymentDollar: 90000,
      downPaymentPercent: 20,
      rate: 6.5,
      propertyAddress: '1234 Main Street',
      propertyCity: 'Salt Lake City',
      propertyState: 'UT',
      propertyZip: '84101',
      isTBD: false,
      realtorEmail: 'realtor@example.com',
      realtorName: 'Jane Realtor',
      realtorPhone: '801.555.1234',
      homeSaleContingent: false,
      appraisalWaiver: 'NONE',
      status: 'ACTIVE',
      expiresAt,
    },
  });
  console.log('Created sample loan:', sampleLoan.id);

  console.log('Seeding complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
