import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/session';
import { recordAudit } from '@/lib/audit';
import { rememberFactoryProfile } from '@/lib/factoryProfilesServer';

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q');
    const status = searchParams.get('status');

    const where: any = {};
    if (status && status !== 'ALL') where.status = status;
    if (q) {
      where.OR = [
        { refNo: { contains: q, mode: 'insensitive' } },
        { enterpriseName: { contains: q, mode: 'insensitive' } },
        { employerNameKh: { contains: q } },
        { employerNameEn: { contains: q, mode: 'insensitive' } },
        { workersJson: { contains: q, mode: 'insensitive' } },
      ];
    }

    const certificates = await prisma.employmentCertificate.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ success: true, certificates });
  } catch (error: any) {
    console.error('Error fetching employment certificates:', error);
    return NextResponse.json(
      { error: 'Failed to fetch employment certificates' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const workersArr = Array.isArray(body.workers) ? body.workers : [];

    const now = new Date();
    const prefix = `WKB-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
    const existingCount = await prisma.employmentCertificate.count({
      where: { refNo: { startsWith: prefix } },
    });
    const refNo = `${prefix}-${String(existingCount + 1).padStart(4, '0')}`;

    const created = await prisma.employmentCertificate.create({
      data: {
        refNo,
        employerNameKh: body.employerNameKh || '',
        employerNameEn: body.employerNameEn || '',
        employerGender: body.employerGender || 'MALE',
        employerNationality: body.employerNationality || 'ខ្មែរ',
        enterpriseName: body.enterpriseName || 'រោងចក្រ / សហគ្រាស',
        enterpriseNature: body.enterpriseNature || 'ផលិតសម្លៀកបំពាក់',
        tinNo: body.tinNo || '',
        registrationNo: body.registrationNo || '',
        empHouseNo: body.empHouseNo || '',
        empStreet: body.empStreet || '',
        empBlock: body.empBlock || '',
        empVillage: body.empVillage || '',
        empCommune: body.empCommune || '',
        empDistrict: body.empDistrict || '',
        empProvince: body.empProvince || 'ភ្នំពេញ',
        empPhone: body.empPhone || '',
        issueLocation: body.issueLocation || 'រាជធានីភ្នំពេញ',
        issueDate: body.issueDate ? new Date(body.issueDate) : new Date(),
        workersJson: JSON.stringify(workersArr),
        totalWorkers: workersArr.length,
        status: body.status || 'DRAFT',
        notes: body.notes || null,
      },
    });

    await recordAudit({
      action: 'CREATE',
      module: 'EMPLOYEES',
      userId: session.userId,
      userRole: session.role,
      targetId: created.id,
      targetName: `${created.refNo} (${workersArr.length} workers)`,
      details: `Created MLVT Cambodian Employment Certificate batch ${created.refNo}`,
    });

    await rememberFactoryProfile({
      name: created.enterpriseName,
      enterpriseNature: created.enterpriseNature,
      tinNo: created.tinNo,
      registrationNo: created.registrationNo,
      employerNameKh: created.employerNameKh,
      employerNameEn: created.employerNameEn,
      employerGender: created.employerGender,
      employerNationality: created.employerNationality,
      houseNo: created.empHouseNo,
      street: created.empStreet,
      block: created.empBlock,
      village: created.empVillage,
      commune: created.empCommune,
      district: created.empDistrict,
      province: created.empProvince,
      phone: created.empPhone,
      issueLocation: created.issueLocation,
    });

    return NextResponse.json({ success: true, certificate: created }, { status: 201 });
  } catch (error: any) {
    console.error('Error creating employment certificate:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create employment certificate' },
      { status: 500 }
    );
  }
}
