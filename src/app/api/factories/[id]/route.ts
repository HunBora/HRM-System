import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/session';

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

    if (body.isDefault) {
      await prisma.factoryProfile.updateMany({
        where: { isDefault: true, NOT: { id } },
        data: { isDefault: false },
      });
    }

    const updated = await prisma.factoryProfile.update({
      where: { id },
      data: {
        ...(body.name !== undefined ? { name: String(body.name).trim() } : {}),
        ...(body.nameKh !== undefined ? { nameKh: body.nameKh } : {}),
        ...(body.enterpriseNature !== undefined ? { enterpriseNature: body.enterpriseNature } : {}),
        ...(body.tinNo !== undefined ? { tinNo: body.tinNo } : {}),
        ...(body.registrationNo !== undefined ? { registrationNo: body.registrationNo } : {}),
        ...(body.mlvtRegNo !== undefined ? { mlvtRegNo: body.mlvtRegNo } : {}),
        ...(body.mlvtRegDate !== undefined ? { mlvtRegDate: body.mlvtRegDate } : {}),
        ...(body.employerNameKh !== undefined ? { employerNameKh: body.employerNameKh } : {}),
        ...(body.employerNameEn !== undefined ? { employerNameEn: body.employerNameEn } : {}),
        ...(body.employerGender !== undefined ? { employerGender: body.employerGender } : {}),
        ...(body.employerNationality !== undefined ? { employerNationality: body.employerNationality } : {}),
        ...(body.representativeRole !== undefined ? { representativeRole: body.representativeRole } : {}),
        ...(body.houseNo !== undefined ? { houseNo: body.houseNo } : {}),
        ...(body.street !== undefined ? { street: body.street } : {}),
        ...(body.block !== undefined ? { block: body.block } : {}),
        ...(body.village !== undefined ? { village: body.village } : {}),
        ...(body.commune !== undefined ? { commune: body.commune } : {}),
        ...(body.district !== undefined ? { district: body.district } : {}),
        ...(body.province !== undefined ? { province: body.province } : {}),
        ...(body.phone !== undefined ? { phone: body.phone } : {}),
        ...(body.issueLocation !== undefined ? { issueLocation: body.issueLocation } : {}),
        ...(body.departmentKeywords !== undefined ? { departmentKeywords: body.departmentKeywords } : {}),
        ...(body.isDefault !== undefined ? { isDefault: Boolean(body.isDefault) } : {}),
      },
    });

    return NextResponse.json({ success: true, factory: updated });
  } catch (error: any) {
    console.error('Error updating factory:', error);
    return NextResponse.json({ error: error.message || 'Failed to update factory' }, { status: 500 });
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
    await prisma.factoryProfile.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting factory:', error);
    return NextResponse.json({ error: error.message || 'Failed to delete factory' }, { status: 500 });
  }
}
