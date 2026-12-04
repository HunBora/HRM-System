import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/session';
import { redirect } from 'next/navigation';
import UnifiedSettingsHub from './UnifiedSettingsHub';

export default async function SettingsPage({ searchParams }: { searchParams?: Promise<{ tab?: string }> }) {
  const session = await getSession();
  if (session?.role !== 'ADMIN') {
    redirect('/dashboard');
  }
  const resolvedParams = searchParams ? await searchParams : undefined;
  const [settings, factories] = await Promise.all([
    prisma.companySettings.findUnique({
      where: { id: 'default' },
    }),
    prisma.factoryProfile.findMany({
      orderBy: [{ isDefault: 'desc' }, { name: 'asc' }],
    }),
  ]);

  return (
    <div>
      <UnifiedSettingsHub settings={settings} factories={factories} initialTab={resolvedParams?.tab} />
    </div>
  );
}
