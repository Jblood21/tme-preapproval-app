import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateLetter } from '@/lib/letter-generator';
import { AppraisalWaiver } from '@prisma/client';

interface ZapierPayload {
  ariveId: string;
  borrowerFirstName: string;
  borrowerLastName: string;
  coBorrowerFirstName?: string;
  coBorrowerLast?: string;
  loanType: string;
  approvalTier: string;
  creditScoreDisplay?: string;
  salesPrice: number;
  baseLoanAmount: number;
  downPaymentDollar?: number;
  downPaymentPercent?: number;
  interestRate?: number;
  propertyStreet?: string;
  propertyCity?: string;
  propertyState?: string;
  propertyZip?: string;
  isTBD?: boolean;
  buyingAgentName?: string;
  buyingAgentEmail?: string;
  buyingAgentPhone?: string;
  homeSaleContingent?: boolean;
  appraisalWaiver?: string;
}

function parseAppraisalWaiver(value?: string): AppraisalWaiver {
  if (!value) return 'NONE';
  const upper = value.toUpperCase();
  if (upper === 'ELIGIBLE') return 'ELIGIBLE';
  if (upper === 'CONFIRMED') return 'CONFIRMED';
  return 'NONE';
}

export async function POST(request: NextRequest) {
  try {
    const zapierSecret = request.headers.get('x-zapier-secret');
    if (!zapierSecret || zapierSecret !== process.env.ZAPIER_SECRET) {
      console.error('Invalid or missing Zapier secret');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload: ZapierPayload = await request.json();

    if (!payload.ariveId || !payload.borrowerFirstName || !payload.borrowerLastName) {
      console.error('Missing required fields');
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 90);

    const loan = await prisma.loan.upsert({
      where: { ariveId: payload.ariveId },
      create: {
        ariveId: payload.ariveId,
        borrowerFirst: payload.borrowerFirstName,
        borrowerLast: payload.borrowerLastName,
        coBorrowerFirst: payload.coBorrowerFirstName || null,
        coBorrowerLast: payload.coBorrowerLast || null,
        loanType: payload.loanType,
        approvalTier: payload.approvalTier,
        creditScoreDisplay: payload.creditScoreDisplay || null,
        salesPrice: payload.salesPrice,
        loanAmount: payload.baseLoanAmount,
        downPaymentDollar: payload.downPaymentDollar || null,
        downPaymentPercent: payload.downPaymentPercent || null,
        rate: payload.interestRate || null,
        propertyAddress: payload.propertyStreet || null,
        propertyCity: payload.propertyCity || null,
        propertyState: payload.propertyState || null,
        propertyZip: payload.propertyZip || null,
        isTBD: payload.isTBD || false,
        realtorEmail: payload.buyingAgentEmail || null,
        realtorName: payload.buyingAgentName || null,
        realtorPhone: payload.buyingAgentPhone || null,
        homeSaleContingent: payload.homeSaleContingent || false,
        appraisalWaiver: parseAppraisalWaiver(payload.appraisalWaiver),
        status: 'ACTIVE',
        expiresAt,
      },
      update: {
        borrowerFirst: payload.borrowerFirstName,
        borrowerLast: payload.borrowerLastName,
        coBorrowerFirst: payload.coBorrowerFirstName || null,
        coBorrowerLast: payload.coBorrowerLast || null,
        loanType: payload.loanType,
        approvalTier: payload.approvalTier,
        creditScoreDisplay: payload.creditScoreDisplay || null,
        salesPrice: payload.salesPrice,
        loanAmount: payload.baseLoanAmount,
        downPaymentDollar: payload.downPaymentDollar || null,
        downPaymentPercent: payload.downPaymentPercent || null,
        rate: payload.interestRate || null,
        propertyAddress: payload.propertyStreet || null,
        propertyCity: payload.propertyCity || null,
        propertyState: payload.propertyState || null,
        propertyZip: payload.propertyZip || null,
        isTBD: payload.isTBD || false,
        realtorEmail: payload.buyingAgentEmail || null,
        realtorName: payload.buyingAgentName || null,
        realtorPhone: payload.buyingAgentPhone || null,
        homeSaleContingent: payload.homeSaleContingent || false,
        appraisalWaiver: parseAppraisalWaiver(payload.appraisalWaiver),
        status: 'ACTIVE',
        expiresAt,
      },
    });

    if (payload.buyingAgentEmail) {
      const existingAccess = await prisma.realtorAccess.findFirst({
        where: { loanId: loan.id, realtorEmail: payload.buyingAgentEmail },
      });
      if (!existingAccess) {
        await prisma.realtorAccess.create({
          data: { loanId: loan.id, realtorEmail: payload.buyingAgentEmail },
        });
      }
    }

    try {
      await generateLetter(loan.id);
    } catch (letterError) {
      console.error('Letter generation failed:', letterError);
    }

    return NextResponse.json({ success: true, loanId: loan.id }, { status: 200 });
  } catch (error) {
    console.error('Zapier webhook error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
