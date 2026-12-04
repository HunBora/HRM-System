import React from 'react';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/session';
import { redirect } from 'next/navigation';
import WorkbookListClient from './WorkbookListClient';

export const dynamic = 'force-dynamic';

export default async function WorkbooksPage() {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  const [certificates, employees, settings, latestContract, suspensions, factoryProfiles] = await Promise.all([
    prisma.employmentCertificate.findMany({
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
        maritalStatus: true,
        spouseName: true,
        basicSalary: true,
        nationality: true,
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
      },
    }),
    prisma.suspensionRequest.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: {
        id: true,
        refNo: true,
        letterNo: true,
        totalWorkers: true,
        employeesJson: true,
      },
    }),
    prisma.factoryProfile.findMany({
      orderBy: [{ isDefault: 'desc' }, { name: 'asc' }],
    }),
  ]);

  return (
    <WorkbookListClient
      initialCertificates={certificates}
      employees={employees}
      settings={settings}
      defaultContractInfo={latestContract}
      suspensions={suspensions}
      factories={factoryProfiles}
    />
  );
}
