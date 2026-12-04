import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/session';
import { parseAddressParts } from '@/lib/workbookCertUtils';

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const factories = await prisma.factoryProfile.findMany({
      orderBy: [{ isDefault: 'desc' }, { name: 'asc' }],
    });

    return NextResponse.json({ success: true, factories });
  } catch (error: any) {
    console.error('Error fetching factories:', error);
    return NextResponse.json({ error: 'Failed to fetch factories' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const name = String(body.name || '').trim();
    if (!name) {
      return NextResponse.json({ error: 'សូមបញ្ចូលឈ្មោះរោងចក្រ / សហគ្រាស' }, { status: 400 });
    }

    const parsedFromFull = body.fullAddress ? parseAddressParts(body.fullAddress) : null;
    const isDefault = Boolean(body.isDefault);

    if (isDefault) {
      await prisma.factoryProfile.updateMany({
        where: { isDefault: true },
        data: { isDefault: false },
      });
    }

    const data = {
      name,
      nameKh: body.nameKh ?? name,
      enterpriseNature: body.enterpriseNature || 'ផលិតសម្លៀកបំពាក់',
      tinNo: body.tinNo ?? '',
      registrationNo: body.registrationNo ?? '',
      mlvtRegNo: body.mlvtRegNo ?? '',
      mlvtRegDate: body.mlvtRegDate ?? '',
      employerNameKh: body.employerNameKh ?? '',
      employerNameEn: body.employerNameEn ?? '',
      employerGender: body.employerGender === 'FEMALE' ? 'FEMALE' : 'MALE',
      employerNationality: body.employerNationality || 'ខ្មែរ',
      representativeRole: body.representativeRole || 'នាយកក្រុមហ៊ុន / តំណាងនិយោជក',
      houseNo: body.houseNo ?? parsedFromFull?.houseNo ?? '',
      street: body.street ?? parsedFromFull?.street ?? '',
      block: body.block ?? parsedFromFull?.block ?? '',
      village: body.village ?? parsedFromFull?.village ?? '',
      commune: body.commune ?? parsedFromFull?.commune ?? '',
      district: body.district ?? parsedFromFull?.district ?? '',
      province: body.province || parsedFromFull?.province || 'ភ្នំពេញ',
      phone: body.phone ?? '',
      issueLocation: body.issueLocation || 'រាជធានីភ្នំពេញ',
      departmentKeywords: body.departmentKeywords ?? '',
      isDefault,
    };

    const factory = await prisma.factoryProfile.upsert({
      where: { name },
      update: data,
      create: data,
    });

    return NextResponse.json({ success: true, factory }, { status: 201 });
  } catch (error: any) {
    console.error('Error saving factory:', error);
    return NextResponse.json({ error: error.message || 'Failed to save factory' }, { status: 500 });
  }
}
