import { prisma } from './prisma';
import { generatePDF } from './pdf-generator';
import { put } from '@vercel/blob';
import { Loan } from '@prisma/client';

interface CreditScoreAnalysis {
  scores: number[];
  tier: 'exceptional' | 'strong' | 'approved' | 'none';
  displayText: string;
  showScores: boolean;
  isSingleQualifying: boolean;
}

interface BorrowerNameInfo {
  displayName: string;
  firstName: string;
  pronoun: 'their' | 'his' | 'her';
  possessive: string;
  isJoint: boolean;
}

export interface LetterContent {
  reLine: string;
  addressLine: string;
  opening: string;
  strengthP1: string;
  strengthP2: string;
  closing: string;
  supportingDocs: string | null;
  contactLine: string;
}

function parseCreditScores(creditScoreDisplay: string | null): CreditScoreAnalysis {
  if (!creditScoreDisplay || creditScoreDisplay.trim() === '') {
    return { scores: [], tier: 'none', displayText: '', showScores: false, isSingleQualifying: false };
  }
  const scoreStr = creditScoreDisplay.trim();
  let scores: number[] = [];
  if (scoreStr.includes(' and ')) {
    const parts = scoreStr.split(' and ').map(s => parseInt(s.trim(), 10));
    scores = parts.filter(n => !isNaN(n));
  } else {
    const score = parseInt(scoreStr, 10);
    if (!isNaN(score)) scores = [score];
  }
  if (scores.length === 0) {
    return { scores: [], tier: 'none', displayText: '', showScores: false, isSingleQualifying: false };
  }
  const qualifyingScores = scores.filter(s => s >= 700);
  if (qualifyingScores.length === 0) {
    return { scores, tier: 'approved', displayText: '', showScores: false, isSingleQualifying: false };
  }
  if (scores.length === 1) {
    const score = scores[0];
    if (score >= 740) return { scores, tier: 'exceptional', displayText: score.toString(), showScores: true, isSingleQualifying: false };
    if (score >= 700) return { scores, tier: 'strong', displayText: score.toString(), showScores: true, isSingleQualifying: false };
  }
  if (scores.length === 2) {
    const [score1, score2] = scores;
    const both740Plus = score1 >= 740 && score2 >= 740;
    const both700Plus = score1 >= 700 && score2 >= 700;
    const oneQualifies = (score1 >= 700 && score2 < 700) || (score2 >= 700 && score1 < 700);
    if (oneQualifies) {
      const qualifyingScore = score1 >= 700 ? score1 : score2;
      return { scores: [qualifyingScore], tier: qualifyingScore >= 740 ? 'exceptional' : 'strong', displayText: qualifyingScore.toString(), showScores: true, isSingleQualifying: true };
    }
    if (both740Plus) return { scores, tier: 'exceptional', displayText: score1 + ' and ' + score2, showScores: true, isSingleQualifying: false };
    if (both700Plus) return { scores, tier: 'strong', displayText: score1 + ' and ' + score2, showScores: true, isSingleQualifying: false };
  }
  return { scores, tier: 'approved', displayText: '', showScores: false, isSingleQualifying: false };
}

export function getBorrowerNameInfo(loan: Loan): BorrowerNameInfo {
  const hasCoB = loan.coBorrowerFirst && loan.coBorrowerLast;
  if (!hasCoB) {
    return {
      displayName: loan.borrowerFirst + ' ' + loan.borrowerLast,
      firstName: loan.borrowerFirst,
      pronoun: 'their',
      possessive: loan.borrowerFirst + "'s",
      isJoint: false,
    };
  }
  const sameLastName = loan.borrowerLast === loan.coBorrowerLast;
  const displayName = sameLastName
    ? loan.borrowerFirst + ' and ' + loan.coBorrowerFirst + ' ' + loan.borrowerLast
    : loan.borrowerFirst + ' ' + loan.borrowerLast + ' and ' + loan.coBorrowerFirst + ' ' + loan.coBorrowerLast;
  return {
    displayName,
    firstName: loan.borrowerFirst + ' and ' + loan.coBorrowerFirst,
    pronoun: 'their',
    possessive: loan.borrowerFirst + ' and ' + loan.coBorrowerFirst + "'s",
    isJoint: true,
  };
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount);
}

export function getApprovalTypeLabel(tier: string): string {
  switch (tier) {
    case 'Pre-Underwritten Approved': return 'Pre-Underwritten Approval';
    case 'Pre-Approved': return 'Pre-Approval';
    case 'Credit Pre-Qualified': return 'Credit Pre-Qualification';
    default: return 'Pre-Approval';
  }
}

function getProgramPhrase(loanType: string): { financing: string; terms: string; appraisal: string } {
  switch (loanType) {
    case 'Conventional': return { financing: 'conventional financing', terms: 'most favorable loan terms available through conventional financing', appraisal: 'a compliant appraisal supporting the purchase price' };
    case 'FHA': return { financing: 'FHA financing', terms: 'most favorable loan terms available under the FHA program', appraisal: 'a compliant FHA appraisal supporting the purchase price' };
    case 'VA': return { financing: 'VA financing', terms: 'most favorable loan terms available through VA financing', appraisal: 'a compliant VA appraisal supporting the purchase price' };
    case 'USDA': return { financing: 'USDA financing', terms: 'most favorable loan terms available under the USDA program', appraisal: 'a compliant appraisal supporting the purchase price' };
    default: return { financing: 'conventional financing', terms: 'most favorable loan terms available through conventional financing', appraisal: 'a compliant appraisal supporting the purchase price' };
  }
}

function generateReverseMortgageLetter(loan: Loan, borrower: BorrowerNameInfo): LetterContent {
  const addressLine = loan.isTBD ? '' : loan.propertyAddress + ', ' + loan.propertyCity + ', ' + loan.propertyState + ' ' + loan.propertyZip;
  const reLine = 'Reverse Mortgage Pre-Approval for ' + borrower.displayName;
  const opening = loan.isTBD
    ? borrower.firstName + ' is pre-approved for reverse mortgage financing with a principal limit up to ' + formatCurrency(loan.salesPrice) + '.'
    : borrower.firstName + ' is pre-approved for reverse mortgage financing on the home located at ' + loan.propertyAddress + ' in ' + loan.propertyCity + ' with a principal limit up to ' + formatCurrency(loan.salesPrice) + '.';
  const strengthP1 = 'The pre-approval of ' + borrower.possessive + ' reverse mortgage is based on ' + borrower.pronoun + ' age qualification, sufficient equity in the subject property, and confirmation that the property will serve as ' + borrower.pronoun + ' primary residence.';
  const strengthP2 = borrower.firstName + " has demonstrated the ability and willingness to maintain the property and continue paying property taxes and homeowner's insurance as required under the reverse mortgage program.";
  const closing = 'Based on these factors, ' + borrower.firstName + ' can proceed with ' + borrower.pronoun + ' reverse mortgage pending a formal underwriter review including a compliant FHA appraisal, an acceptable title insurance commitment, evidence of appropriate property insurance, and completion of HUD-required counseling if not yet completed.';
  const contactLine = "Please contact me directly with any questions regarding " + borrower.displayName + "'s reverse mortgage pre-approval and financing.";
  return { reLine, addressLine, opening, strengthP1, strengthP2, closing, supportingDocs: null, contactLine };
}

function generateTier3Letter(loan: Loan, borrower: BorrowerNameInfo, creditAnalysis: CreditScoreAnalysis, program: { financing: string; terms: string; appraisal: string }): LetterContent {
  const addressLine = loan.isTBD ? '' : loan.propertyAddress + ', ' + loan.propertyCity + ', ' + loan.propertyState + ' ' + loan.propertyZip;
  const reLine = 'Pre-Underwritten Approval for ' + borrower.displayName;
  
  let opening: string;
  if (loan.isTBD) {
    opening = borrower.firstName + ' is credit and income pre-underwritten approved for the purchase of a home at a price up to ' + formatCurrency(loan.salesPrice) + ' using ' + program.financing + '.';
  } else {
    opening = borrower.firstName + ' is credit and income pre-underwritten approved for purchase financing on the home located at ' + loan.propertyAddress + ' in ' + loan.propertyCity + ' using ' + program.financing + ' at a purchase price of ' + formatCurrency(loan.salesPrice) + '.';
  }
  if (loan.appraisalWaiver === 'CONFIRMED') {
    opening += ' This transaction qualifies for an appraisal waiver, so no appraisal is required for financing.';
  }

  let strengthP1: string;
  if (creditAnalysis.tier === 'exceptional') {
    strengthP1 = 'The pre-approval of ' + borrower.possessive + ' loan is aided by ' + borrower.possessive + ' spotless credit history and exceptional borrower profile, including excellent FICO scores of ' + creditAnalysis.displayText + '. As such, ' + borrower.firstName + ' is credit qualified for the ' + program.terms + '.';
  } else if (creditAnalysis.tier === 'strong') {
    strengthP1 = 'The pre-approval of ' + borrower.possessive + ' loan is aided by ' + borrower.possessive + ' strong credit history and solid borrower profile, including FICO scores of ' + creditAnalysis.displayText + '. As such, ' + borrower.firstName + ' is credit qualified for the ' + program.terms + '.';
  } else {
    strengthP1 = 'The pre-approval of ' + borrower.possessive + ' loan is aided by ' + borrower.possessive + ' reviewed and approved credit profile. As such, ' + borrower.firstName + ' is credit qualified for the ' + program.terms + '.';
  }

  const strengthP2 = borrower.firstName + ' has verified consistent, stable income and is credit and income pre-approved as noted above. ' + borrower.firstName + ' has also documented sufficient personal assets for this transaction from personal savings.';

  const closingConditions = loan.appraisalWaiver === 'CONFIRMED'
    ? 'an acceptable title insurance commitment, and evidence of appropriate property insurance'
    : program.appraisal + ', an acceptable title insurance commitment, and evidence of appropriate property insurance';

  let closing: string;
  if (loan.homeSaleContingent) {
    closing = 'Based on these factors, ' + borrower.firstName + ' can close in a very timely manner contingent on the sale of ' + borrower.possessive + ' current home, and pending a formal underwriter review of ' + borrower.possessive + ' file including ' + closingConditions + '.';
  } else {
    closing = 'Based on these factors, ' + borrower.firstName + ' can close in a very timely manner pending a formal underwriter review of ' + borrower.possessive + ' file including ' + closingConditions + '.';
  }

  let supportingDocs: string | null = null;
  if (loan.loanType !== 'Reverse Mortgage') {
    if (creditAnalysis.showScores) {
      const creditQuality = creditAnalysis.tier === 'exceptional' ? 'excellent' : 'strong';
      supportingDocs = 'With this letter I am including the following supporting documents:\n\u2014 Page one of the conventional AUS underwriting findings verifying ' + borrower.possessive + ' pre-approval\n\u2014 Page one of ' + borrower.possessive + ' credit report documenting ' + creditQuality + ' credit scores';
    } else {
      supportingDocs = 'With this letter I am including the following supporting documents:\n\u2014 Page one of the conventional AUS underwriting findings verifying ' + borrower.possessive + ' pre-approval';
    }
  }

  const contactLine = "Please contact me directly with any questions regarding " + borrower.displayName + "'s pre-underwritten approval and financing.";
  return { reLine, addressLine, opening, strengthP1, strengthP2, closing, supportingDocs, contactLine };
}

function generateTier2Letter(loan: Loan, borrower: BorrowerNameInfo, creditAnalysis: CreditScoreAnalysis, program: { financing: string; terms: string; appraisal: string }): LetterContent {
  const addressLine = loan.isTBD ? '' : loan.propertyAddress + ', ' + loan.propertyCity + ', ' + loan.propertyState + ' ' + loan.propertyZip;
  const reLine = 'Pre-Approval for ' + borrower.displayName;

  let opening;
  if (loan.isTBD) {
    opening = borrower.firstName + ' is pre-approved for the purchase of a home at a price up to ' + formatCurrency(loan.salesPrice) + ' using ' + program.financing + '.';
  } else {
    opening = borrower.firstName + ' is pre-approved for purchase financing on the home located at ' + loan.propertyAddress + ' in ' + loan.propertyCity + ' using ' + program.financing + ' at a purchase price of ' + formatCurrency(loan.salesPrice) + '.';
  }

  let strengthP1;
  if (creditAnalysis.tier === 'exceptional') {
    strengthP1 = 'The pre-approval of ' + borrower.possessive + ' loan is based on ' + borrower.possessive + ' spotless credit history and exceptional borrower profile, including excellent FICO scores of ' + creditAnalysis.displayText + '.';
  } else if (creditAnalysis.tier === 'strong') {
    strengthP1 = 'The pre-approval of ' + borrower.possessive + ' loan is based on ' + borrower.possessive + ' strong credit history and solid borrower profile, including FICO scores of ' + creditAnalysis.displayText + '.';
  } else {
    strengthP1 = 'The pre-approval of ' + borrower.possessive + ' loan is based on ' + borrower.possessive + ' reviewed and approved credit profile.';
  }

  const strengthP2 = borrower.firstName + ' has provided all documentation needed to verify stable income and employment and has documented sufficient personal assets for this transaction from personal savings.';

  let closing;
  if (loan.homeSaleContingent) {
    closing = 'Based on these factors, ' + borrower.firstName + ' can close in a very timely manner on purchase financing contingent on the sale of ' + borrower.possessive + ' current home, and pending a final underwriter review of ' + borrower.possessive + ' file including a fully executed sales contract, ' + program.appraisal + ', an acceptable title insurance commitment, and evidence of appropriate property insurance.';
  } else {
    closing = 'Based on these factors, ' + borrower.firstName + ' can close in a very timely manner on purchase financing pending a final underwriter review of ' + borrower.possessive + ' file including a fully executed sales contract, ' + program.appraisal + ', an acceptable title insurance commitment, and evidence of appropriate property insurance.';
  }

  const contactLine = "Please contact me directly with any questions regarding " + borrower.displayName + "'s pre-approval and financing.";
  return { reLine, addressLine, opening, strengthP1, strengthP2, closing, supportingDocs: null, contactLine };
}

function generateTier1Letter(loan: Loan, borrower: BorrowerNameInfo, creditAnalysis: CreditScoreAnalysis, program: { financing: string; terms: string; appraisal: string }): LetterContent {
  const addressLine = loan.isTBD ? '' : loan.propertyAddress + ', ' + loan.propertyCity + ', ' + loan.propertyState + ' ' + loan.propertyZip;
  const reLine = 'Credit Pre-Qualification for ' + borrower.displayName;

  let opening;
  if (loan.isTBD) {
    opening = borrower.firstName + ' is credit pre-qualified for the purchase of a home at a price up to ' + formatCurrency(loan.salesPrice) + ' using ' + program.financing + '.';
  } else {
    opening = borrower.firstName + ' is credit pre-qualified for purchase financing on the home located at ' + loan.propertyAddress + ' in ' + loan.propertyCity + ' using ' + program.financing + ' at a purchase price of ' + formatCurrency(loan.salesPrice) + '.';
  }

  let strengthP1;
  if (creditAnalysis.showScores) {
    const scoreQuality = creditAnalysis.tier === 'exceptional' ? 'excellent' : 'solid';
    strengthP1 = 'The pre-qualification of ' + borrower.possessive + ' loan is based on a thorough review of ' + borrower.possessive + ' credit profile, including ' + scoreQuality + ' FICO scores of ' + creditAnalysis.displayText + '.';
  } else {
    strengthP1 = 'The pre-qualification of ' + borrower.possessive + ' loan is based on a thorough review of ' + borrower.possessive + ' credit profile.';
  }

  const strengthP2 = 'Income and asset documentation is currently in process. Upon completion of full income and asset verification, ' + borrower.possessive + ' approval will be updated accordingly.';

  const closing = 'Based on these factors, ' + borrower.firstName + ' is pre-qualified for purchase financing pending a formal underwriter review, a fully executed sales contract, ' + program.appraisal + ', an acceptable title insurance commitment, and evidence of appropriate property insurance.';

  const contactLine = "Please contact me directly with any questions regarding " + borrower.displayName + "'s pre-qualification and financing.";
  return { reLine, addressLine, opening, strengthP1, strengthP2, closing, supportingDocs: null, contactLine };
}

export function generateLetterContent(loan: Loan, priceOverride?: number): LetterContent {
  const effectiveLoan = priceOverride ? { ...loan, salesPrice: priceOverride } : loan;
  const borrower = getBorrowerNameInfo(effectiveLoan);
  const creditAnalysis = parseCreditScores(effectiveLoan.creditScoreDisplay);
  const program = getProgramPhrase(effectiveLoan.loanType);

  if (effectiveLoan.loanType === 'Reverse Mortgage') {
    return generateReverseMortgageLetter(effectiveLoan, borrower);
  }

  switch (effectiveLoan.approvalTier) {
    case 'Pre-Underwritten Approved':
      return generateTier3Letter(effectiveLoan, borrower, creditAnalysis, program);
    case 'Pre-Approved':
      return generateTier2Letter(effectiveLoan, borrower, creditAnalysis, program);
    case 'Credit Pre-Qualified':
      return generateTier1Letter(effectiveLoan, borrower, creditAnalysis, program);
    default:
      return generateTier2Letter(effectiveLoan, borrower, creditAnalysis, program);
  }
}

export function generateFileName(loan: Loan): string {
  const borrower = getBorrowerNameInfo(loan);
  const approvalType = getApprovalTypeLabel(loan.approvalTier);
  if (loan.isTBD || !loan.propertyAddress) {
    return borrower.displayName + ' - ' + approvalType + ' - TBD.pdf';
  }
  return loan.propertyAddress + ' - ' + borrower.displayName + ' - ' + approvalType + '.pdf';
}

export async function generateLetter(loanId: string, priceOverride?: number): Promise<string> {
  const loan = await prisma.loan.findUnique({
    where: { id: loanId },
    include: { letters: { orderBy: { version: 'desc' }, take: 1 } },
  });

  if (!loan) {
    throw new Error('Loan not found');
  }

  const content = generateLetterContent(loan, priceOverride);
  const fileName = generateFileName(loan);
  const pdfBytes = await generatePDF(loan, content);
  
  const blob = await put(fileName, Buffer.from(pdfBytes), {
    access: 'public',
    contentType: 'application/pdf',
  });

  const currentVersion = loan.letters.length > 0 ? loan.letters[0].version : 0;
  const newVersion = currentVersion + 1;

  await prisma.letter.create({
    data: {
      loanId: loan.id,
      version: newVersion,
      pdfUrl: blob.url,
    },
  });

  return blob.url;
}

export async function generateLetterForRealtor(loanId: string, priceOverride: number): Promise<Uint8Array> {
  const loan = await prisma.loan.findUnique({ where: { id: loanId } });
  if (!loan) throw new Error('Loan not found');
  const content = generateLetterContent(loan, priceOverride);
  return generatePDF(loan, content);
}
