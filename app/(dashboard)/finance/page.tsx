'use client';

import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/Card';

export default function FinanceHubPage() {
  const router = useRouter();

  const links = [
    {
      title: 'Fee Structures',
      description: 'Define tuition and other fee items',
      href: '/finance/structures',
    },
    {
      title: 'Invoices',
      description: 'Generate and view fee invoices',
      href: '/finance/invoices',
    },
    {
      title: 'Outstanding Balances',
      description: 'View unpaid and partially paid fees by student',
      href: '/finance/outstanding',
    },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-text-primary mb-6">Finance Management</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {links.map((link) => (
          <button
            key={link.title}
            onClick={() => router.push(link.href)}
            className="w-full text-left"
          >
            <Card className="cursor-pointer hover:shadow-md transition-shadow">
              <h2 className="text-lg font-semibold text-text-primary">{link.title}</h2>
              <p className="mt-1 text-sm text-text-muted">{link.description}</p>
            </Card>
          </button>
        ))}
      </div>
    </div>
  );
}
