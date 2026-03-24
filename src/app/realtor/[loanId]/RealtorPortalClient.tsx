'use client';

import { useState } from 'react';
import { Loan, Letter } from '@prisma/client';

interface LoanWithLetters extends Loan {
  letters: Letter[];
}

interface Props {
  loan: LoanWithLetters;
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

function getTierLabel(tier: string): string {
  switch (tier) {
    case 'Pre-Underwritten Approved': return 'Pre-Underwritten';
    case 'Pre-Approved': return 'Pre-Approved';
    case 'Credit Pre-Qualified': return 'Pre-Qualified';
    default: return tier;
  }
}

function getTierBadgeClass(tier: string): string {
  switch (tier) {
    case 'Pre-Underwritten Approved': return 'bg-green-500 text-white';
    case 'Pre-Approved': return 'bg-blue-500 text-white';
    case 'Credit Pre-Qualified': return 'bg-gray-500 text-white';
    default: return 'bg-gray-500 text-white';
  }
}

export default function RealtorPortalClient({ loan }: Props) {
  const [price, setPrice] = useState(loan.salesPrice.toString());
  const [downloading, setDownloading] = useState(false);

  const borrowerName = loan.coBorrowerFirst
    ? loan.borrowerFirst + ' and ' + loan.coBorrowerFirst + ' ' + loan.borrowerLast
    : loan.borrowerFirst + ' ' + loan.borrowerLast;

  const daysUntilExpiry = Math.ceil((new Date(loan.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24));

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const priceNum = parseFloat(price.replace(/[^0-9.]/g, ''));
      const res = await fetch('/api/realtor/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ loanId: loan.id, price: priceNum }),
      });
      
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'Pre-Approval-Letter.pdf';
        a.click();
        window.URL.revokeObjectURL(url);
      }
    } finally {
      setDownloading(false);
    }
  };

  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/[^0-9]/g, '');
    setPrice(val);
  };

  return (
    <div className="min-h-screen bg-brand-white">
      <header className="bg-brand-forest text-white py-4">
        <div className="max-w-lg mx-auto px-4">
          <h1 className="font-playfair text-xl text-brand-gold">The Mortgage Expert</h1>
          <p className="text-sm text-gray-300">Pre-Approval Portal</p>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-6">
        <div className="card mb-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="font-playfair text-xl text-brand-forest">{borrowerName}</h2>
              <p className="text-gray-600 text-sm mt-1">
                {loan.isTBD ? 'Property TBD' : loan.propertyAddress + ', ' + loan.propertyCity}
              </p>
            </div>
            <span className={"px-3 py-1 rounded-full text-sm font-medium " + getTierBadgeClass(loan.approvalTier)}>
              {getTierLabel(loan.approvalTier)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm mb-4">
            <div>
              <p className="text-gray-500">Loan Type</p>
              <p className="font-medium">{loan.loanType}</p>
            </div>
            <div>
              <p className="text-gray-500">Approval Amount</p>
              <p className="font-medium">{formatCurrency(loan.salesPrice)}</p>
            </div>
          </div>

          <div className="text-sm">
            <p className="text-gray-500">Expires</p>
            <p className={"font-medium " + (daysUntilExpiry <= 7 ? 'text-yellow-600' : '')}>
              {new Date(loan.expiresAt).toLocaleDateString()} ({daysUntilExpiry} days)
            </p>
          </div>
        </div>

        <div className="card">
          <h3 className="font-playfair text-lg text-brand-forest mb-4">Download Letter</h3>
          
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Offer Price
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
              <input
                type="text"
                value={price ? parseInt(price).toLocaleString() : ''}
                onChange={handlePriceChange}
                className="input pl-7"
                placeholder="Enter offer price"
              />
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Letter will be generated with this price
            </p>
          </div>

          <button
            onClick={handleDownload}
            disabled={downloading || !price}
            className="btn-primary w-full disabled:opacity-50"
          >
            {downloading ? 'Generating...' : 'Download Letter'}
          </button>
        </div>

        <div className="mt-6 text-center text-sm text-gray-500">
          <p>Questions? Contact Alan Blood</p>
          <p className="text-brand-gold">801.706.2802</p>
        </div>
      </main>
    </div>
  );
}
