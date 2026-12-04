import React from 'react';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/session';
import { redirect } from 'next/navigation';
import SuspensionClient from './SuspensionClient';

export const dynamic = 'force-dynamic';

export default async function SuspensionsPage() {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  const [suspensions, employees, settings, latestContract, factoryProfiles] = await Promise.all([
    prisma.suspensionRequest.findMany({
      orderBy: { createdAt: 'desc' },
    }),
    prisma.employee.findMany({
      where: { status: 'ACTIVE' },
      select: {
        id: true,
        employeeId: true,
        firstNameEn: true,
        lastNameEn: true,
        firstNameKh: true,
        lastNameKh: true,
        gender: true,
        dob: true,
        nationalId: true,
        nssfNo: true,
        cardNo: true,
        position: true,
        department: true,
        line: true,
        hireDate: true,
        phone: true,
        photoUrl: true,
        address: true,
      },
      orderBy: { employeeId: 'asc' },
    }),
    prisma.companySettings.findUnique({
      where: { id: 'default' },
    }),
    prisma.contract.findFirst({
      orderBy: { createdAt: 'desc' },
      select: {
        companyAddress: true,
        representative: true,
        representativeRole: true,
      },
    }),
    prisma.factoryProfile.findMany({
      orderBy: [{ isDefault: 'desc' }, { name: 'asc' }],
    }),
  ]);

  return (
    <SuspensionClient
      initialSuspensions={suspensions}
      employees={employees}
      settings={settings}
      defaultContractInfo={latestContract}
      factories={factoryProfiles}
      userRole={session.role}
    />
  );
}
