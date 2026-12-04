import React from 'react';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/session';
import { notFound, redirect } from 'next/navigation';
import WorkbookDetailClient from './WorkbookDetailClient';

export const dynamic = 'force-dynamic';

export default async function WorkbookDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  const { id } = await params;

  const [certificate, employees, factoryProfiles] = await Promise.all([
    prisma.employmentCertificate.findUnique({
      where: { id },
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
    prisma.factoryProfile.findMany({
      orderBy: [{ isDefault: 'desc' }, { name: 'asc' }],
    }),
  ]);

  if (!certificate) {
    return notFound();
  }

  return (
    <WorkbookDetailClient
      initialCertificate={certificate}
      employees={employees}
      factories={factoryProfiles}
    />
  );
}
