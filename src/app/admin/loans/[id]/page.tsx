import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';
import LoanDetailClient from './LoanDetailClient';
import jwt from 'jsonwebtoken';

export default async function LoanDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  
  const loan = await prisma.loan.findUnique({
    where: { id },
    include: {
      letters: {
        orderBy: { version: 'desc' },
      },
    },
  });

  if (!loan) {
    notFound();
  }

  const token = jwt.sign(
    { loanId: loan.id, exp: Math.floor(Date.now() / 1000) + (90 * 24 * 60 * 60) },
    process.env.REALTOR_TOKEN_SECRET || 'fallback-secret'
  );
  const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
  const realtorUrl = baseUrl + '/realtor/' + loan.id + '?token=' + token;

  return <LoanDetailClient loan={loan} realtorUrl={realtorUrl} />;
}
