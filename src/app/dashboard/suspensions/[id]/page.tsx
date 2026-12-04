import React from 'react';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/session';
import { notFound, redirect } from 'next/navigation';
import SuspensionDetailClient from './SuspensionDetailClient';

export const dynamic = 'force-dynamic';

export default async function SuspensionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  const { id } = await params;

  const [suspension, settings, employees] = await Promise.all([
    prisma.suspensionRequest.findUnique({
      where: { id },
    }),
    prisma.companySettings.findUnique({
      where: { id: 'default' },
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
  ]);

  if (!suspension) {
    return notFound();
  }

  return (
    <SuspensionDetailClient
      initialSuspension={suspension}
      employees={employees}
      settings={settings}
      userRole={session.role}
    />
  );
}
