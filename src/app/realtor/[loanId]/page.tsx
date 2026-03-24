import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';
import jwt from 'jsonwebtoken';
import RealtorPortalClient from './RealtorPortalClient';

interface PageProps {
  params: Promise<{ loanId: string }>;
  searchParams: Promise<{ token?: string }>;
}

export default async function RealtorPortalPage({ params, searchParams }: PageProps) {
  const { loanId } = await params;
  const { token } = await searchParams;

  if (!token) {
    notFound();
  }

  try {
    const decoded = jwt.verify(token, process.env.REALTOR_TOKEN_SECRET || 'fallback-secret') as { loanId: string };
    if (decoded.loanId !== loanId) {
      notFound();
    }
  } catch {
    notFound();
  }

  const loan = await prisma.loan.findUnique({
    where: { id: loanId },
    include: {
      letters: {
        orderBy: { version: 'desc' },
        take: 1,
      },
    },
  });

  if (!loan) {
    notFound();
  }

  return <RealtorPortalClient loan={loan} />;
}
