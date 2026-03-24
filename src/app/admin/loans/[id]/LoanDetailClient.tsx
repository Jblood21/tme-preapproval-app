'use client';

import { useState } from 'react';
import { Loan, Letter } from '@prisma/client';
import Link from 'next/link';

interface LoanWithLetters extends Loan {
  letters: Letter[];
}

interface Props {
  loan: LoanWithLetters;
  realtorUrl: string;
}


function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function LoanDetailClient({ loan, realtorUrl }: Props) {
  const [regenerating, setRegenerating] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  const handleRegenerate = async () => {
    setRegenerating(true);
    try {
      const res = await fetch('/api/loans/' + loan.id + '/regenerate', { method: 'POST' });
      if (res.ok) {
        window.location.reload();
      }
    } finally {
      setRegenerating(false);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(null), 2000);
  };


  const fullBorrowerName = loan.coBorrowerFirst
    ? loan.borrowerFirst + ' ' + loan.borrowerLast + ' and ' + loan.coBorrowerFirst + ' ' + (loan.coBorrowerLast || loan.borrowerLast)
    : loan.borrowerFirst + ' ' + loan.borrowerLast;

  const propertyLine = loan.isTBD ? 'TBD' : loan.propertyAddress + ', ' + loan.propertyCity;


  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link href="/admin" className="text-brand-forest hover:text-brand-gold text-sm">
            Back to Pipeline
          </Link>
          <h1 className="font-playfair text-2xl text-brand-forest mt-2">
            {fullBorrowerName}
          </h1>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="font-playfair text-lg text-brand-forest mb-4">Loan Details</h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-gray-500">Arive ID</dt>
              <dd className="font-medium">{loan.ariveId}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">Loan Type</dt>
              <dd className="font-medium">{loan.loanType}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">Sales Price</dt>
              <dd className="font-medium">{formatCurrency(loan.salesPrice)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">Property</dt>
              <dd className="font-medium">{propertyLine}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">Expires</dt>
              <dd className="font-medium">{new Date(loan.expiresAt).toLocaleDateString()}</dd>
            </div>
          </dl>
        </div>

        <div className="card">
          <h2 className="font-playfair text-lg text-brand-forest mb-4">Realtor Portal Link</h2>
          <div className="flex items-center space-x-2">
            <input type="text" value={realtorUrl} readOnly className="input text-sm flex-1" />
            <button onClick={() => copyToClipboard(realtorUrl, 'url')} className="btn-outline text-sm px-3 py-2">
              {copied === 'url' ? 'Copied!' : 'Copy'}
            </button>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-playfair text-lg text-brand-forest">Letters</h2>
          <button onClick={handleRegenerate} disabled={regenerating} className="btn-primary text-sm disabled:opacity-50">
            {regenerating ? 'Regenerating...' : 'Regenerate Letter'}
          </button>
        </div>
        {loan.letters.length > 0 ? (
          <div className="space-y-2">
            {loan.letters.map((letter) => (
              <div key={letter.id} className="flex items-center justify-between py-2 border-b last:border-0">
                <div>
                  <span className="font-medium">Version {letter.version}</span>
                  <span className="text-gray-500 text-sm ml-2">{new Date(letter.createdAt).toLocaleString()}</span>
                </div>
                <a href={letter.pdfUrl} target="_blank" rel="noopener noreferrer" className="text-brand-forest hover:text-brand-gold text-sm font-medium">
                  Download PDF
                </a>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-sm">No letters generated yet.</p>
        )}
      </div>
    </div>
  );
}
