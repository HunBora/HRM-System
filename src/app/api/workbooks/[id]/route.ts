import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/session';
import { recordAudit } from '@/lib/audit';
import { rememberFactoryProfile } from '@/lib/factoryProfilesServer';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const certificate = await prisma.employmentCertificate.findUnique({
      where: { id },
    });

    if (!certificate) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, certificate });
  } catch (error: any) {
    console.error('Error fetching employment certificate:', error);
    return NextResponse.json({ error: 'Failed to fetch' }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();

    const data: any = {};
    const fields = [
      'employerNameKh',
      'employerNameEn',
      'employerGender',
      'employerNationality',
      'enterpriseName',
      'enterpriseNature',
      'tinNo',
      'registrationNo',
      'empHouseNo',
      'empStreet',
      'empBlock',
      'empVillage',
      'empCommune',
      'empDistrict',
      'empProvince',
      'empPhone',
      'issueLocation',
      'status',
      'notes',
    ];

    for (const f of fields) {
      if (body[f] !== undefined) data[f] = body[f];
    }
    if (body.issueDate) data.issueDate = new Date(body.issueDate);

    if (body.workers !== undefined) {
      const workersArr = Array.isArray(body.workers) ? body.workers : [];
      data.workersJson = JSON.stringify(workersArr);
      data.totalWorkers = workersArr.length;
    }

    const updated = await prisma.employmentCertificate.update({
      where: { id },
      data,
    });

    await recordAudit({
      action: 'UPDATE',
      module: 'EMPLOYEES',
      userId: session.userId,
      userRole: session.role,
      targetId: updated.id,
      targetName: updated.refNo,
      details: `Updated MLVT Employment Certificate ${updated.refNo} (${updated.totalWorkers} workers)`,
    });

    await rememberFactoryProfile({
      name: updated.enterpriseName,
      enterpriseNature: updated.enterpriseNature,
      tinNo: updated.tinNo,
      registrationNo: updated.registrationNo,
      employerNameKh: updated.employerNameKh,
      employerNameEn: updated.employerNameEn,
      employerGender: updated.employerGender,
      employerNationality: updated.employerNationality,
      houseNo: updated.empHouseNo,
      street: updated.empStreet,
      block: updated.empBlock,
      village: updated.empVillage,
      commune: updated.empCommune,
      district: updated.empDistrict,
      province: updated.empProvince,
      phone: updated.empPhone,
      issueLocation: updated.issueLocation,
    });

    return NextResponse.json({ success: true, certificate: updated });
  } catch (error: any) {
    console.error('Error updating employment certificate:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const deleted = await prisma.employmentCertificate.delete({
      where: { id },
    });

    await recordAudit({
      action: 'DELETE',
      module: 'EMPLOYEES',
      userId: session.userId,
      userRole: session.role,
      targetId: id,
      targetName: deleted.refNo,
      details: `Deleted MLVT Employment Certificate ${deleted.refNo}`,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting employment certificate:', error);
    return NextResponse.json({ error: 'Failed to delete' }, { status: 500 });
  }
}
