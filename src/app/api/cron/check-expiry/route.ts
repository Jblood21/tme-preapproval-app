import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  const expectedToken = 'Bearer ' + process.env.CRON_SECRET;

  if (!authHeader || authHeader !== expectedToken) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const now = new Date();
    const sevenDaysFromNow = new Date();
    sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);

    // Find expiring loans
    const expiringLoans = await prisma.loan.findMany({
      where: {
        status: 'ACTIVE',
        expiresAt: {
          gte: now,
          lte: sevenDaysFromNow,
        },
      },
    });

    for (const loan of expiringLoans) {
      console.log('Loan expiring soon:', loan.id, loan.borrowerFirst, loan.borrowerLast, loan.expiresAt);
    }

    // Mark expired loans
    const expiredResult = await prisma.loan.updateMany({
      where: {
        status: 'ACTIVE',
        expiresAt: {
          lt: now,
        },
      },
      data: {
        status: 'EXPIRED',
      },
    });

    return NextResponse.json({
      success: true,
      expiringSoon: expiringLoans.length,
      markedExpired: expiredResult.count,
    });
  } catch (error) {
    console.error('Cron job failed:', error);
    return NextResponse.json({ error: 'Cron job failed' }, { status: 500 });
  }
}
