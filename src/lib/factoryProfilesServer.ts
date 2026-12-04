import { prisma } from '@/lib/prisma';
import { parseAddressParts } from './workbookCertUtils';

export interface FactoryUpsertPayload {
  name?: string | null;
  enterpriseNature?: string | null;
  tinNo?: string | null;
  registrationNo?: string | null;
  mlvtRegNo?: string | null;
  mlvtRegDate?: string | null;
  employerNameKh?: string | null;
  employerNameEn?: string | null;
  employerGender?: string | null;
  employerNationality?: string | null;
  representativeRole?: string | null;
  houseNo?: string | null;
  street?: string | null;
  block?: string | null;
  village?: string | null;
  commune?: string | null;
  district?: string | null;
  province?: string | null;
  phone?: string | null;
  issueLocation?: string | null;
  fullAddress?: string | null;
  isDefault?: boolean;
}

/**
 * Auto-remembers non-empty factory legal & contact fields whenever saved
 * from Workbooks, Suspensions, or Master Settings so future forms auto-fill.
 */
export async function rememberFactoryProfile(payload: FactoryUpsertPayload) {
  const name = String(payload.name || '').trim();
  if (!name || name === 'ក្រុមហ៊ុន / សហគ្រាស' || name === 'រោងចក្រ / សហគ្រាស') {
    return null;
  }

  try {
    const existing = await prisma.factoryProfile.findUnique({ where: { name } });
    const parsedAddr = payload.fullAddress ? parseAddressParts(payload.fullAddress) : null;

    const pick = (nextVal: string | null | undefined, prevVal: string | null | undefined, fallback = '') => {
      const clean = (nextVal || '').trim();
      return clean ? clean : (prevVal || fallback);
    };

    if (payload.isDefault) {
      await prisma.factoryProfile.updateMany({
        where: { isDefault: true, NOT: { name } },
        data: { isDefault: false },
      });
    }

    const updateData = {
      enterpriseNature: pick(payload.enterpriseNature, existing?.enterpriseNature, 'ផលិតសម្លៀកបំពាក់'),
      tinNo: pick(payload.tinNo, existing?.tinNo),
      registrationNo: pick(payload.registrationNo, existing?.registrationNo),
      mlvtRegNo: pick(payload.mlvtRegNo, existing?.mlvtRegNo),
      mlvtRegDate: pick(payload.mlvtRegDate, existing?.mlvtRegDate),
      employerNameKh: pick(payload.employerNameKh, existing?.employerNameKh),
      employerNameEn: pick(payload.employerNameEn, existing?.employerNameEn),
      employerGender: payload.employerGender === 'FEMALE' ? 'FEMALE' : (existing?.employerGender || 'MALE'),
      employerNationality: pick(payload.employerNationality, existing?.employerNationality, 'ខ្មែរ'),
      representativeRole: pick(payload.representativeRole, existing?.representativeRole, 'នាយកក្រុមហ៊ុន / តំណាងនិយោជក'),
      houseNo: pick(payload.houseNo ?? parsedAddr?.houseNo, existing?.houseNo),
      street: pick(payload.street ?? parsedAddr?.street, existing?.street),
      block: pick(payload.block ?? parsedAddr?.block, existing?.block),
      village: pick(payload.village ?? parsedAddr?.village, existing?.village),
      commune: pick(payload.commune ?? parsedAddr?.commune, existing?.commune),
      district: pick(payload.district ?? parsedAddr?.district, existing?.district),
      province: pick(payload.province ?? parsedAddr?.province, existing?.province, 'ភ្នំពេញ'),
      phone: pick(payload.phone, existing?.phone),
      issueLocation: pick(payload.issueLocation, existing?.issueLocation, 'រាជធានីភ្នំពេញ'),
      ...(payload.isDefault !== undefined ? { isDefault: payload.isDefault } : {}),
    };

    if (existing) {
      return await prisma.factoryProfile.update({
        where: { id: existing.id },
        data: updateData,
      });
    }

    const totalCount = await prisma.factoryProfile.count();
    return await prisma.factoryProfile.create({
      data: {
        name,
        nameKh: name,
        ...updateData,
        isDefault: payload.isDefault ?? totalCount === 0,
      },
    });
  } catch (err) {
    console.warn('Could not auto-remember factory profile:', err);
    return null;
  }
}
