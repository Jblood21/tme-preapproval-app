import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { Loan } from '@prisma/client';
import { LetterContent } from './letter-generator';

const COLORS = {
  forest: { r: 20/255, g: 40/255, b: 10/255 },
  gold: { r: 160/255, g: 130/255, b: 50/255 },
  white: { r: 253/255, g: 252/255, b: 248/255 },
  charcoal: { r: 26/255, g: 26/255, b: 26/255 },
};

export async function generatePDF(loan: Loan, content: LetterContent): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([612, 792]); // Letter size
  
  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const { width, height } = page.getSize();
  const margin = 50;
  let y = height - margin;

  // Background
  page.drawRectangle({
    x: 0,
    y: 0,
    width: width,
    height: height,
    color: rgb(COLORS.white.r, COLORS.white.g, COLORS.white.b),
  });

  // Top gold rule line (5pt)
  page.drawRectangle({
    x: 0,
    y: height - 5,
    width: width,
    height: 5,
    color: rgb(COLORS.gold.r, COLORS.gold.g, COLORS.gold.b),
  });
  y -= 10;

  // Logo placeholder box (left side)
  page.drawRectangle({
    x: margin,
    y: y - 50,
    width: 150,
    height: 50,
    borderColor: rgb(0.7, 0.7, 0.7),
    borderWidth: 1,
  });
  page.drawText('[LOGO PLACEHOLDER]', {
    x: margin + 20,
    y: y - 30,
    size: 10,
    font: helvetica,
    color: rgb(0.5, 0.5, 0.5),
  });
  y -= 60;

  // Gold separator below header
  page.drawRectangle({
    x: margin,
    y: y,
    width: width - (margin * 2),
    height: 2,
    color: rgb(COLORS.gold.r, COLORS.gold.g, COLORS.gold.b),
  });
  y -= 30;

  // Date
  const today = new Date().toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });
  page.drawText(today, {
    x: margin,
    y: y,
    size: 11,
    font: helvetica,
    color: rgb(COLORS.charcoal.r, COLORS.charcoal.g, COLORS.charcoal.b),
  });
  y -= 25;

  // RE block with gold accent
  page.drawRectangle({
    x: margin - 3,
    y: y - 40,
    width: 3,
    height: 45,
    color: rgb(COLORS.gold.r, COLORS.gold.g, COLORS.gold.b),
  });

  page.drawText('RE: ' + content.reLine, {
    x: margin + 5,
    y: y,
    size: 11,
    font: helveticaBold,
    color: rgb(COLORS.charcoal.r, COLORS.charcoal.g, COLORS.charcoal.b),
  });
  y -= 15;

  if (content.addressLine) {
    page.drawText('    ' + content.addressLine, {
      x: margin + 5,
      y: y,
      size: 11,
      font: helveticaBold,
      color: rgb(COLORS.charcoal.r, COLORS.charcoal.g, COLORS.charcoal.b),
    });
    y -= 15;
  }
  y -= 25;

  // Helper function to wrap text
  const wrapText = (text: string, maxWidth: number, font: typeof helvetica, fontSize: number): string[] => {
    const words = text.split(' ');
    const lines: string[] = [];
    let currentLine = '';

    for (const word of words) {
      const testLine = currentLine ? currentLine + ' ' + word : word;
      const testWidth = font.widthOfTextAtSize(testLine, fontSize);
      
      if (testWidth > maxWidth && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    }
    if (currentLine) {
      lines.push(currentLine);
    }
    return lines;
  };

  const maxWidth = width - (margin * 2);
  const fontSize = 11;
  const lineHeight = 16;

  // Opening paragraph
  const openingLines = wrapText(content.opening, maxWidth, helvetica, fontSize);
  for (const line of openingLines) {
    page.drawText(line, {
      x: margin,
      y: y,
      size: fontSize,
      font: helvetica,
      color: rgb(COLORS.charcoal.r, COLORS.charcoal.g, COLORS.charcoal.b),
    });
    y -= lineHeight;
  }
  y -= 10;

  // Strength Paragraph 1
  const strength1Lines = wrapText(content.strengthP1, maxWidth, helvetica, fontSize);
  for (const line of strength1Lines) {
    page.drawText(line, {
      x: margin,
      y: y,
      size: fontSize,
      font: helvetica,
      color: rgb(COLORS.charcoal.r, COLORS.charcoal.g, COLORS.charcoal.b),
    });
    y -= lineHeight;
  }
  y -= 10;

  // Strength Paragraph 2
  const strength2Lines = wrapText(content.strengthP2, maxWidth, helvetica, fontSize);
  for (const line of strength2Lines) {
    page.drawText(line, {
      x: margin,
      y: y,
      size: fontSize,
      font: helvetica,
      color: rgb(COLORS.charcoal.r, COLORS.charcoal.g, COLORS.charcoal.b),
    });
    y -= lineHeight;
  }
  y -= 10;

  // Closing paragraph
  const closingLines = wrapText(content.closing, maxWidth, helvetica, fontSize);
  for (const line of closingLines) {
    page.drawText(line, {
      x: margin,
      y: y,
      size: fontSize,
      font: helvetica,
      color: rgb(COLORS.charcoal.r, COLORS.charcoal.g, COLORS.charcoal.b),
    });
    y -= lineHeight;
  }
  y -= 10;

  // Supporting docs (if present)
  if (content.supportingDocs) {
    const docsLines = content.supportingDocs.split('\n');
    for (const line of docsLines) {
      const wrappedLines = wrapText(line, maxWidth, helvetica, fontSize);
      for (const wLine of wrappedLines) {
        page.drawText(wLine, {
          x: margin,
          y: y,
          size: fontSize,
          font: helvetica,
          color: rgb(COLORS.charcoal.r, COLORS.charcoal.g, COLORS.charcoal.b),
        });
        y -= lineHeight;
      }
    }
    y -= 10;
  }

  // Contact line
  const contactLines = wrapText(content.contactLine, maxWidth, helvetica, fontSize);
  for (const line of contactLines) {
    page.drawText(line, {
      x: margin,
      y: y,
      size: fontSize,
      font: helvetica,
      color: rgb(COLORS.charcoal.r, COLORS.charcoal.g, COLORS.charcoal.b),
    });
    y -= lineHeight;
  }
  y -= 25;

  // Signature block
  page.drawText('Sincerely,', {
    x: margin,
    y: y,
    size: fontSize,
    font: helvetica,
    color: rgb(COLORS.charcoal.r, COLORS.charcoal.g, COLORS.charcoal.b),
  });
  y -= 40;

  page.drawText('Alan Blood', {
    x: margin,
    y: y,
    size: 12,
    font: helveticaBold,
    color: rgb(COLORS.forest.r, COLORS.forest.g, COLORS.forest.b),
  });
  y -= 14;

  page.drawText('Mortgage Loan Officer | NMLS# 210945', {
    x: margin,
    y: y,
    size: 10,
    font: helvetica,
    color: rgb(COLORS.charcoal.r, COLORS.charcoal.g, COLORS.charcoal.b),
  });
  y -= 12;

  page.drawText('CFG Home Loans | NMLS# 3146', {
    x: margin,
    y: y,
    size: 10,
    font: helvetica,
    color: rgb(COLORS.charcoal.r, COLORS.charcoal.g, COLORS.charcoal.b),
  });
  y -= 12;

  page.drawText('801.706.2802', {
    x: margin,
    y: y,
    size: 10,
    font: helvetica,
    color: rgb(COLORS.charcoal.r, COLORS.charcoal.g, COLORS.charcoal.b),
  });
  y -= 12;

  page.drawText('AlanBlood@TheMortgageExpert.com', {
    x: margin,
    y: y,
    size: 10,
    font: helvetica,
    color: rgb(COLORS.gold.r, COLORS.gold.g, COLORS.gold.b),
  });
  y -= 12;

  page.drawText('810 Shepard Ln Ste 100, Farmington UT 84025', {
    x: margin,
    y: y,
    size: 10,
    font: helvetica,
    color: rgb(COLORS.charcoal.r, COLORS.charcoal.g, COLORS.charcoal.b),
  });

  // Watermark placeholder (right side, 5% opacity effect)
  page.drawRectangle({
    x: width - 150,
    y: height / 2 - 50,
    width: 100,
    height: 100,
    borderColor: rgb(0.9, 0.9, 0.9),
    borderWidth: 1,
  });
  page.drawText('[WATERMARK]', {
    x: width - 140,
    y: height / 2,
    size: 8,
    font: helvetica,
    color: rgb(0.9, 0.9, 0.9),
  });

  // Footer - charcoal band
  const footerHeight = 60;
  page.drawRectangle({
    x: 0,
    y: 0,
    width: width,
    height: footerHeight,
    color: rgb(COLORS.charcoal.r, COLORS.charcoal.g, COLORS.charcoal.b),
  });

  // Gold rule above footer
  page.drawRectangle({
    x: 0,
    y: footerHeight,
    width: width,
    height: 2,
    color: rgb(COLORS.gold.r, COLORS.gold.g, COLORS.gold.b),
  });

  // Footer content - left side
  page.drawText('Alan Blood | Mortgage Loan Officer', {
    x: margin,
    y: footerHeight - 20,
    size: 9,
    font: helveticaBold,
    color: rgb(1, 1, 1),
  });
  page.drawText('801.706.2802 | AlanBlood@TheMortgageExpert.com', {
    x: margin,
    y: footerHeight - 32,
    size: 8,
    font: helvetica,
    color: rgb(COLORS.gold.r, COLORS.gold.g, COLORS.gold.b),
  });

  // QR code placeholder (center)
  page.drawRectangle({
    x: width / 2 - 20,
    y: 10,
    width: 40,
    height: 40,
    borderColor: rgb(0.5, 0.5, 0.5),
    borderWidth: 1,
  });
  page.drawText('[QR]', {
    x: width / 2 - 10,
    y: 25,
    size: 8,
    font: helvetica,
    color: rgb(0.5, 0.5, 0.5),
  });

  // Headshot placeholder (right)
  page.drawRectangle({
    x: width - margin - 40,
    y: 10,
    width: 40,
    height: 40,
    borderColor: rgb(0.5, 0.5, 0.5),
    borderWidth: 1,
  });
  page.drawText('[PHOTO]', {
    x: width - margin - 35,
    y: 25,
    size: 7,
    font: helvetica,
    color: rgb(0.5, 0.5, 0.5),
  });

  // Equal Housing Lender text
  page.drawText('Equal Housing Lender', {
    x: width - margin - 100,
    y: footerHeight - 20,
    size: 7,
    font: helvetica,
    color: rgb(1, 1, 1),
  });

  return pdfDoc.save();
}
