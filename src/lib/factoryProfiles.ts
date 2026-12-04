import { parseAddressParts } from './workbookCertUtils';

export interface FactoryProfileItem {
  id: string;
  name: string;
  nameKh?: string | null;
  enterpriseNature: string;
  tinNo?: string | null;
  registrationNo?: string | null;
  mlvtRegNo?: string | null;
  mlvtRegDate?: string | null;
  employerNameKh?: string | null;
  employerNameEn?: string | null;
  employerGender: string;
  employerNationality: string;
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
  departmentKeywords?: string | null;
  isDefault: boolean;
}

export function formatFactoryFullAddress(f: Partial<FactoryProfileItem>): string {
  const parts: string[] = [];
  if (f.houseNo?.trim()) parts.push(`ផ្ទះលេខ ${f.houseNo.trim()}`);
  if (f.street?.trim()) parts.push(`ផ្លូវ ${f.street.trim()}`);
  if (f.block?.trim()) parts.push(`ក្រុម ${f.block.trim()}`);
  if (f.village?.trim()) parts.push(`ភូមិ ${f.village.trim()}`);
  if (f.commune?.trim()) parts.push(`ឃុំ-សង្កាត់ ${f.commune.trim()}`);
  if (f.district?.trim()) parts.push(`ក្រុង-ស្រុក-ខណ្ឌ ${f.district.trim()}`);
  if (f.province?.trim()) parts.push(`រាជធានី-ខេត្ត ${f.province.trim()}`);
  return parts.join(' ');
}

export function buildFallbackFactoryFromSettings(
  settings?: any,
  contract?: { companyAddress?: string | null; representative?: string | null; representativeRole?: string | null } | null
): FactoryProfileItem | null {
  if (!settings?.companyName) return null;
  const parsed = parseAddressParts(settings.companyAddress || contract?.companyAddress || '');
  return {
    id: 'settings-default',
    name: settings.companyName,
    nameKh: settings.companyName,
    enterpriseNature: settings.enterpriseNature || 'ផលិតសម្លៀកបំពាក់',
    tinNo: settings.tinNo || '',
    registrationNo: settings.registrationNo || '',
    mlvtRegNo: settings.mlvtRegNo || '',
    mlvtRegDate: settings.mlvtRegDate || '',
    employerNameKh: settings.employerNameKh || contract?.representative || '',
    employerNameEn: settings.employerNameEn || '',
    employerGender: settings.employerGender === 'FEMALE' ? 'FEMALE' : 'MALE',
    employerNationality: 'ខ្មែរ',
    representativeRole: settings.representativeRole || contract?.representativeRole || 'នាយកក្រុមហ៊ុន / តំណាងនិយោជក',
    houseNo: parsed.houseNo || '',
    street: parsed.street || '',
    block: parsed.block || '',
    village: parsed.village || '',
    commune: parsed.commune || '',
    district: parsed.district || '',
    province: parsed.province || 'ភ្នំពេញ',
    phone: settings.contactPhone || '',
    issueLocation: 'រាជធានីភ្នំពេញ',
    departmentKeywords: '',
    isDefault: true,
  };
}

export function matchFactoryByDepartment(
  factories: FactoryProfileItem[],
  departments: Array<string | null | undefined>
): FactoryProfileItem | null {
  if (!factories.length || !departments.length) return null;
  const cleanDepts = departments.map((d) => (d || '').trim().toLowerCase()).filter(Boolean);
  if (cleanDepts.length === 0) return null;

  for (const f of factories) {
    const keywords = (f.departmentKeywords || '')
      .split(/[,;/\n]+/)
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean);
    const factoryNameTokens = [f.name, f.nameKh || '']
      .map((n) => n.trim().toLowerCase())
      .filter((n) => n.length >= 2);
    const allTokens = [...keywords, ...factoryNameTokens];

    for (const dept of cleanDepts) {
      if (allTokens.some((tok) => dept.includes(tok) || (tok.length >= 3 && tok.includes(dept)))) {
        return f;
      }
    }
  }
  return null;
}

export function getDefaultFactory(factories: FactoryProfileItem[]): FactoryProfileItem | null {
  if (!factories.length) return null;
  return factories.find((f) => f.isDefault) || factories[0];
}
