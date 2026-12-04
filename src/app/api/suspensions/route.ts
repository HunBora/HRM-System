import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/session';
import { recordAudit } from '@/lib/audit';
import { rememberFactoryProfile } from '@/lib/factoryProfilesServer';
import {
  computeWorkerCounts,
  DEFAULT_SUSPENSION_ATTACHMENTS,
  SuspensionEmployeeRow,
} from '@/lib/suspensionUtils';

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const q = searchParams.get('q');

    const where: any = {};
    if (status && status !== 'ALL') {
      where.status = status;
    }
    if (q) {
      where.OR = [
        { refNo: { contains: q, mode: 'insensitive' } },
        { letterNo: { contains: q, mode: 'insensitive' } },
        { companyName: { contains: q, mode: 'insensitive' } },
        { representativeName: { contains: q, mode: 'insensitive' } },
        { reasonText: { contains: q, mode: 'insensitive' } },
        { employeesJson: { contains: q, mode: 'insensitive' } },
      ];
    }

    const suspensions = await prisma.suspensionRequest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ success: true, suspensions });
  } catch (error: any) {
    console.error('Error fetching suspension requests:', error);
    return NextResponse.json(
      { error: 'Failed to fetch suspension requests' },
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
    const {
      companyName,
      letterNo,
      companyAddress,
      enterpriseRegNo,
      enterpriseRegDate,
      meetingMinutesDate,
      recipientType,
      recipientTitle,
      provinceName,
      representativeId,
      representativeName,
      representativeRole,
      reasonCategory,
      reasonText,
      startDate,
      endDate,
      durationLabel,
      attachments,
      signLocation,
      signDate,
      signatoryTitle,
      signatoryName,
      unionRepTitle,
      unionRepName,
      preparerTitle,
      preparerName,
      employees,
      page2Orientation,
      rowsPerPage,
      status,
      notes,
    } = body;

    if (!startDate || !endDate) {
      return NextResponse.json(
        { error: 'សូមបញ្ជាក់ថ្ងៃចាប់ផ្តើម និងថ្ងៃបញ្ចប់ការព្យួរការងារ' },
        { status: 400 }
      );
    }

    const empRows: SuspensionEmployeeRow[] = Array.isArray(employees) ? employees : [];
    const counts = computeWorkerCounts(empRows);

    const now = new Date();
    const prefix = `SUSP-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
    const existingCount = await prisma.suspensionRequest.count({
      where: { refNo: { startsWith: prefix } },
    });
    const refNo = `${prefix}-${String(existingCount + 1).padStart(4, '0')}`;

    const attachmentsArr =
      Array.isArray(attachments) && attachments.length > 0
        ? attachments
        : DEFAULT_SUSPENSION_ATTACHMENTS;

    const created = await prisma.suspensionRequest.create({
      data: {
        refNo,
        companyName: companyName || 'ក្រុមហ៊ុន / សហគ្រាស',
        letterNo: letterNo || refNo,
        companyAddress: companyAddress || '',
        enterpriseRegNo: enterpriseRegNo || '',
        enterpriseRegDate: enterpriseRegDate || '',
        meetingMinutesDate: meetingMinutesDate || '',
        recipientType: recipientType || 'MINISTER',
        recipientTitle:
          recipientTitle ||
          'ឯកឧត្តមរដ្ឋមន្ត្រីក្រសួងការងារ និងបណ្តុះបណ្តាលវិជ្ជាជីវៈ',
        provinceName: provinceName || '',
        representativeId: representativeId || null,
        representativeName: representativeName || '',
        representativeRole: representativeRole || '',
        reasonCategory: reasonCategory || 'ECONOMIC',
        reasonText:
          reasonText ||
          'ការធ្លាក់ចុះយ៉ាងគំហុកនៃការបញ្ជាទិញពីអតិថិជន',
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        durationLabel: durationLabel || '',
        attachmentsJson: JSON.stringify(attachmentsArr),
        signLocation: signLocation || 'រាជធានីភ្នំពេញ',
        signDate: signDate ? new Date(signDate) : new Date(),
        signatoryTitle: signatoryTitle || 'នាយកក្រុមហ៊ុន / តំណាងនិយោជក',
        signatoryName: signatoryName || representativeName || '',
        unionRepTitle: unionRepTitle || 'តំណាងកម្មករនិយោជិត / សហជីព',
        unionRepName: unionRepName || '',
        preparerTitle: preparerTitle || 'ប្រធានផ្នែករដ្ឋបាល / ធនធានមនុស្ស',
        preparerName: preparerName || '',
        employeesJson: JSON.stringify(empRows),
        totalWorkers: counts.totalWorkers,
        femaleWorkers: counts.femaleWorkers,
        maleWorkers: counts.maleWorkers,
        page2Orientation: page2Orientation === 'portrait' ? 'portrait' : 'landscape',
        rowsPerPage: Number(rowsPerPage) || 10,
        status: status || 'DRAFT',
        notes: notes || null,
      },
    });

    await recordAudit({
      action: 'CREATE',
      module: 'DISCIPLINARY',
      userId: session.userId,
      userRole: session.role,
      targetId: created.id,
      targetName: `${created.refNo} (${counts.totalWorkers} workers)`,
      details: `Created MLVT Work Suspension Request ${created.refNo} for ${counts.totalWorkers} employees`,
    });

    await rememberFactoryProfile({
      name: created.companyName,
      mlvtRegNo: created.enterpriseRegNo,
      mlvtRegDate: created.enterpriseRegDate,
      fullAddress: created.companyAddress,
      employerNameKh: created.representativeName,
      representativeRole: created.representativeRole,
      issueLocation: created.signLocation,
    });

    return NextResponse.json({ success: true, suspension: created }, { status: 201 });
  } catch (error: any) {
    console.error('Error creating suspension request:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create suspension request' },
      { status: 500 }
    );
  }
}
