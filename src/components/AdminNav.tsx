'use client';

import { signOut } from 'next-auth/react';
import Link from 'next/link';

interface AdminNavProps {
  user: {
    name?: string | null;
    email?: string | null;
  };
}

export default function AdminNav({ user }: AdminNavProps) {
  return (
    <nav className="bg-brand-forest text-white">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-8">
            <Link href="/admin" className="font-playfair text-xl text-brand-gold">
              TME Pre-Approval
            </Link>
            <Link href="/admin" className="hover:text-brand-gold transition-colors">
              Pipeline
            </Link>
          </div>
          
          <div className="flex items-center space-x-4">
            <span className="text-sm text-gray-300">
              {user.name || user.email}
            </span>
            <button
              onClick={() => signOut({ callbackUrl: '/login' })}
              className="text-sm bg-brand-gold text-brand-forest px-4 py-2 rounded-lg hover:bg-opacity-90 transition-colors"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
