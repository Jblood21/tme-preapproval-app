import { prisma } from '@/lib/prisma';
import Link from 'next/link';

function getTierBadgeClass(tier: string): string {
  switch (tier) {
    case 'Pre-Underwritten Approved':
      return 'badge-tier-3';
    case 'Pre-Approved':
      return 'badge-tier-2';
    case 'Credit Pre-Qualified':
      return 'badge-tier-1';
    default:
      return 'badge-tier-2';
  }
}

function getTierLabel(tier: string): string {
  switch (tier) {
    case 'Pre-Underwritten Approved':
      return 'Pre-Underwritten';
    case 'Pre-Approved':
      return 'Pre-Approved';
    case 'Credit Pre-Qualified':
      return 'Pre-Qualified';
    default:
      return tier;
  }
}

function getStatusIndicator(expiresAt: Date, status: string): string {
  if (status === 'EXPIRED') return 'bg-red-500';
  const now = new Date();
  const daysUntilExpiry = Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (daysUntilExpiry <= 7) return 'bg-yellow-500';
  return 'bg-green-500';
}

export default async function AdminDashboard() {
  const loans = await prisma.loan.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      letters: {
        orderBy: { version: 'desc' },
        take: 1,
      },
    },
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-playfair text-2xl text-brand-forest">Loan Pipeline</h1>
        <div className="text-sm text-gray-500">
          {loans.length} loans total
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Borrower
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Loan Type
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tier
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Realtor
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Expires
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loans.map((loan) => (
                <tr key={loan.id} className="hover:bg-gray-50">
                  <td className="px-4 py-4">
                    <div className={"w-3 h-3 rounded-full " + getStatusIndicator(loan.expiresAt, loan.status)} />
                  </td>
                  <td className="px-4 py-4">
                    <div className="font-medium text-brand-charcoal">
                      {loan.borrowerFirst} {loan.borrowerLast}
                      {loan.coBorrowerFirst && (
                        <span className="text-gray-500"> & {loan.coBorrowerFirst}</span>
                      )}
                    </div>
                    <div className="text-sm text-gray-500">
                      {loan.isTBD ? 'TBD' : loan.propertyAddress}
                    </div>
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-600">
                    {loan.loanType}
                  </td>
                  <td className="px-4 py-4">
                    <span className={getTierBadgeClass(loan.approvalTier)}>
                      {getTierLabel(loan.approvalTier)}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-600">
                    {loan.realtorName || '-'}
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-600">
                    {loan.expiresAt.toLocaleDateString()}
                  </td>
                  <td className="px-4 py-4">
                    <Link
                      href={"/admin/loans/" + loan.id}
                      className="text-brand-forest hover:text-brand-gold transition-colors text-sm font-medium"
                    >
                      View Details
                    </Link>
                  </td>
                </tr>
              ))}
              {loans.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                    No loans in the pipeline yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
