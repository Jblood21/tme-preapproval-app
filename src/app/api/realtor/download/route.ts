import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateLetterForRealtor } from '@/lib/letter-generator';

export async function POST(request: NextRequest) {
  try {
    const { loanId, price } = await request.json();

    if (!loanId || !price) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    await prisma.realtorAccess.create({
      data: {
        loanId,
        realtorEmail: 'download',
        priceOverride: price,
        accessedAt: new Date(),
      },
    });

    const pdfBytes = await generateLetterForRealtor(loanId, price);

    return new Response(Buffer.from(pdfBytes), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="Pre-Approval-Letter.pdf"',
      },
    });
  } catch (error) {
    console.error('Realtor download failed:', error);
    return NextResponse.json({ error: 'Failed to generate letter' }, { status: 500 });
  }
}
