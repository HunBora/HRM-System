import {
  EmployeeSource,
  formatDateDDMMYYYY,
  getEmployeeDisplayNameKh,
  matchEmployeeToken,
  matchEmployeesByBulkInput,
  normalizeGenderKh,
} from './suspensionUtils';

export interface WorkbookEmployeeSource extends EmployeeSource {
  maritalStatus?: string | null;
  spouseName?: string | null;
  basicSalary?: number | null;
  nationality?: string | null;
}

export interface WorkbookWorkerForm {
  rowId: string;
  employeeDbId?: string;
  employeeId: string;
  nameKh: string;
  nameEn: string;
  gender: 'MALE' | 'FEMALE';
  nationalId: string;
  dobDay: string;
  dobMonth: string;
  dobYear: string;
  houseNo: string;
  street: string;
  block: string;
  village: string;
  commune: string;
  district: string;
  province: string;
  phone: string;
  maritalStatus: 'SINGLE' | 'DIVORCE' | 'MARRIED';
  marriedTo: string;
  spousePhone: string;
  emergencyName: string;
  emergencyRel: 'SPOUSE' | 'PARENT' | 'SIBLING' | 'OTHER';
  emergencyRelOther: string;
  emgHouseNo: string;
  emgStreet: string;
  emgBlock: string;
  emgVillage: string;
  emgCommune: string;
  emgDistrict: string;
  emgProvince: string;
  emgPhone1: string;
  emgPhone2: string;
  position: string;
  monthlySalary: string;
  startWorkingDate: string;
  photoUrl?: string | null;
}

export function parseAddressParts(rawAddress?: string | null) {
  const addr = (rawAddress || '').trim();
  const result = {
    houseNo: '',
    street: '',
    block: '',
    village: '',
    commune: '',
    district: '',
    province: '',
  };
  if (!addr) return result;

  const grab = (patterns: RegExp[]) => {
    for (const re of patterns) {
      const m = addr.match(re);
      if (m && m[1]) return m[1].trim();
    }
    return '';
  };

  result.houseNo = grab([/(?:ផ្ទះលេខ|No\.?)\s*[:.]?\s*([^,;/\s]+)/i]);
  result.street = grab([/(?:ផ្លូវ|St\.?)\s*[:.]?\s*([^,;/]+)/i]);
  result.block = grab([/(?:ក្រុម|Block)\s*[:.]?\s*([^,;/\s]+)/i]);
  result.village = grab([/(?:ភូមិ|Village)\s*[:.]?\s*([^,;/]+)/i]);
  result.commune = grab([/(?:ឃុំ-សង្កាត់|ឃុំ|សង្កាត់|Commune)\s*[:.]?\s*([^,;/]+)/i]);
  result.district = grab([/(?:ក្រុង-ស្រុក-ខណ្ឌ|ក្រុង|ស្រុក|ខណ្ឌ|District)\s*[:.]?\s*([^,;/]+)/i]);
  result.province = grab([/(?:រាជធានី-ខេត្ត|រាជធានី|ខេត្ត|Province)\s*[:.]?\s*([^,;/]+)/i]);

  // Fallback: if comma-separated parts without labels
  const hasAny = Object.values(result).some(Boolean);
  if (!hasAny) {
    const parts = addr.split(/[,،]+/).map((p) => p.trim()).filter(Boolean);
    if (parts.length === 1) {
      result.province = parts[0];
    } else if (parts.length === 2) {
      result.commune = parts[0];
      result.province = parts[1];
    } else if (parts.length === 3) {
      result.village = parts[0];
      result.commune = parts[1];
      result.province = parts[2];
    } else if (parts.length >= 4) {
      result.village = parts[0];
      result.commune = parts[1];
      result.district = parts[2];
      result.province = parts[3];
    }
  }

  return result;
}

export function normalizeMaritalStatus(val?: string | null): 'SINGLE' | 'DIVORCE' | 'MARRIED' {
  const s = (val || '').trim().toUpperCase();
  if (s === 'MARRIED' || s === 'រៀបការ') return 'MARRIED';
  if (s === 'DIVORCE' || s === 'DIVORCED' || s === 'លែងលះ') return 'DIVORCE';
  return 'SINGLE';
}

export function employeeToWorkbookWorker(emp: WorkbookEmployeeSource): WorkbookWorkerForm {
  const gender: 'MALE' | 'FEMALE' =
    normalizeGenderKh(emp.gender) === 'ស្រី' ? 'FEMALE' : 'MALE';

  let dobDay = '';
  let dobMonth = '';
  let dobYear = '';
  if (emp.dob) {
    const d = new Date(emp.dob);
    if (!isNaN(d.getTime())) {
      dobDay = String(d.getDate()).padStart(2, '0');
      dobMonth = String(d.getMonth() + 1).padStart(2, '0');
      dobYear = String(d.getFullYear());
    }
  }

  const addr = parseAddressParts(emp.address);
  const marital = normalizeMaritalStatus(emp.maritalStatus);
  const marriedTo = marital === 'MARRIED' ? emp.spouseName || '' : '';
  const hasSpouse = marital === 'MARRIED' || Boolean(emp.spouseName);

  const salaryStr =
    emp.basicSalary !== null && emp.basicSalary !== undefined
      ? `${Number(emp.basicSalary).toFixed(2)} USD`
      : '';

  return {
    rowId: `wkb-${emp.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    employeeDbId: emp.id,
    employeeId: emp.employeeId || '',
    nameKh: getEmployeeDisplayNameKh(emp),
    nameEn: `${emp.firstNameEn || ''} ${emp.lastNameEn || ''}`.trim(),
    gender,
    nationalId: emp.nationalId || '',
    dobDay,
    dobMonth,
    dobYear,
    houseNo: addr.houseNo,
    street: addr.street,
    block: addr.block,
    village: addr.village,
    commune: addr.commune,
    district: addr.district,
    province: addr.province,
    phone: emp.phone || '',
    maritalStatus: marital,
    marriedTo,
    spousePhone: '',
    emergencyName: emp.spouseName || '',
    emergencyRel: hasSpouse ? 'SPOUSE' : 'PARENT',
    emergencyRelOther: '',
    emgHouseNo: addr.houseNo,
    emgStreet: addr.street,
    emgBlock: addr.block,
    emgVillage: addr.village,
    emgCommune: addr.commune,
    emgDistrict: addr.district,
    emgProvince: addr.province,
    emgPhone1: emp.phone || '',
    emgPhone2: '',
    position: emp.position || '',
    monthlySalary: salaryStr,
    startWorkingDate: formatDateDDMMYYYY(emp.hireDate),
    photoUrl: emp.photoUrl || null,
  };
}

export function createBlankWorkbookWorker(): WorkbookWorkerForm {
  return {
    rowId: `wkb-manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    employeeId: '',
    nameKh: '',
    nameEn: '',
    gender: 'FEMALE',
    nationalId: '',
    dobDay: '',
    dobMonth: '',
    dobYear: '',
    houseNo: '',
    street: '',
    block: '',
    village: '',
    commune: '',
    district: '',
    province: '',
    phone: '',
    maritalStatus: 'SINGLE',
    marriedTo: '',
    spousePhone: '',
    emergencyName: '',
    emergencyRel: 'PARENT',
    emergencyRelOther: '',
    emgHouseNo: '',
    emgStreet: '',
    emgBlock: '',
    emgVillage: '',
    emgCommune: '',
    emgDistrict: '',
    emgProvince: '',
    emgPhone1: '',
    emgPhone2: '',
    position: '',
    monthlySalary: '',
    startWorkingDate: '',
    photoUrl: null,
  };
}

export { matchEmployeeToken, matchEmployeesByBulkInput };
