export interface EmployeeSource {
  id: string;
  employeeId: string;
  firstNameEn: string;
  lastNameEn: string;
  firstNameKh?: string | null;
  lastNameKh?: string | null;
  gender: string;
  dob?: string | Date | null;
  nationalId?: string | null;
  nssfNo?: string | null;
  cardNo?: string | null;
  position: string;
  department: string;
  line?: string | null;
  hireDate: string | Date;
  phone?: string | null;
  photoUrl?: string | null;
  address?: string | null;
}

export interface SuspensionEmployeeRow {
  rowId: string;
  employeeDbId?: string;
  employeeId: string;
  fullName: string;
  gender: string;
  dob: string;
  nationalId: string;
  nssfNo: string;
  workBookNo: string;
  positionDept: string;
  hireDate: string;
  duration: string;
  note: string;
}

const KHMER_DIGITS = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];

export function toKhmerDigits(input: string | number | null | undefined): string {
  if (input === null || input === undefined) return '';
  return String(input).replace(/\d/g, (d) => KHMER_DIGITS[Number(d)] ?? d);
}

export const KHMER_MONTHS = [
  'មករា',
  'កុម្ភៈ',
  'មីនា',
  'មេសា',
  'ឧសភា',
  'មិថុនា',
  'កក្កដា',
  'សីហា',
  'កញ្ញា',
  'តុលា',
  'វិច្ឆិកា',
  'ធ្នូ'
];

export function formatDateDDMMYYYY(val: string | Date | null | undefined): string {
  if (!val) return '';
  const d = new Date(val);
  if (isNaN(d.getTime())) return '';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

export function formatKhmerDateParts(val: string | Date | null | undefined) {
  const d = val ? new Date(val) : new Date();
  const valid = !isNaN(d.getTime()) ? d : new Date();
  const day = valid.getDate();
  const monthIdx = valid.getMonth();
  const year = valid.getFullYear();

  const dayPadded = String(day).padStart(2, '0');
  const monthPadded = String(monthIdx + 1).padStart(2, '0');

  return {
    day,
    month: monthIdx + 1,
    year,
    dayKh: toKhmerDigits(dayPadded),
    monthKh: KHMER_MONTHS[monthIdx] || '',
    monthNumKh: toKhmerDigits(monthPadded),
    yearKh: toKhmerDigits(year),
    shortDateEn: `${dayPadded}/${monthPadded}/${year}`,
    shortDateKh: `${toKhmerDigits(dayPadded)}/${toKhmerDigits(monthPadded)}/${toKhmerDigits(year)}`
  };
}

export function calculateSuspensionDuration(startDateStr: string, endDateStr: string) {
  const s = new Date(startDateStr);
  const e = new Date(endDateStr);
  if (isNaN(s.getTime()) || isNaN(e.getTime()) || e < s) {
    return {
      days: 0,
      approxMonths: 0,
      exceedsTwoMonths: false,
      labelKh: '............ ខែ/ថ្ងៃ',
      labelShortKh: ''
    };
  }
  const diffMs = e.getTime() - s.getTime();
  const days = Math.round(diffMs / (1000 * 60 * 60 * 24)) + 1;
  const exceedsTwoMonths = days > 62;

  let labelKh = '';
  if (days >= 28 && days <= 31) {
    labelKh = `០១ ខែ (${toKhmerDigits(days)} ថ្ងៃ)`;
  } else if (days >= 58 && days <= 62) {
    labelKh = `០២ ខែ (${toKhmerDigits(days)} ថ្ងៃ)`;
  } else if (days > 31) {
    const months = Math.floor(days / 30);
    const remDays = days % 30;
    labelKh = remDays > 0
      ? `${toKhmerDigits(String(months).padStart(2, '0'))} ខែ ${toKhmerDigits(remDays)} ថ្ងៃ (${toKhmerDigits(days)} ថ្ងៃ)`
      : `${toKhmerDigits(String(months).padStart(2, '0'))} ខែ (${toKhmerDigits(days)} ថ្ងៃ)`;
  } else {
    labelKh = `${toKhmerDigits(days)} ថ្ងៃ`;
  }

  return {
    days,
    approxMonths: Number((days / 30).toFixed(1)),
    exceedsTwoMonths,
    labelKh,
    labelShortKh: labelKh
  };
}

export function normalizeGenderKh(gender?: string | null): string {
  const g = (gender || '').trim().toUpperCase();
  if (g === 'FEMALE' || g === 'F' || g === 'ស្រី') return 'ស្រី';
  return 'ប្រុស';
}

export function getEmployeeDisplayNameKh(emp: EmployeeSource): string {
  const kh = `${emp.lastNameKh || ''} ${emp.firstNameKh || ''}`.trim();
  if (kh) return kh;
  return `${emp.firstNameEn || ''} ${emp.lastNameEn || ''}`.trim();
}

export function employeeToSuspensionRow(
  emp: EmployeeSource,
  defaultDuration = ''
): SuspensionEmployeeRow {
  const posDept = [emp.position, emp.department, emp.line ? `Line ${emp.line}` : '']
    .filter(Boolean)
    .join(' / ');

  return {
    rowId: `row-${emp.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    employeeDbId: emp.id,
    employeeId: emp.employeeId || '',
    fullName: getEmployeeDisplayNameKh(emp),
    gender: normalizeGenderKh(emp.gender),
    dob: formatDateDDMMYYYY(emp.dob),
    nationalId: emp.nationalId || '',
    nssfNo: emp.nssfNo || '',
    workBookNo: emp.employeeId || emp.cardNo || '',
    positionDept: posDept,
    hireDate: formatDateDDMMYYYY(emp.hireDate),
    duration: defaultDuration,
    note: ''
  };
}

export function computeWorkerCounts(rows: SuspensionEmployeeRow[]) {
  const validRows = rows.filter((r) => (r.fullName || '').trim().length > 0 || (r.employeeId || '').trim().length > 0);
  const totalWorkers = validRows.length;
  const femaleWorkers = validRows.filter((r) => normalizeGenderKh(r.gender) === 'ស្រី').length;
  const maleWorkers = totalWorkers - femaleWorkers;
  return { totalWorkers, femaleWorkers, maleWorkers };
}

export function normalizeSearchText(s: string): string {
  return s.replace(/\s+/g, ' ').trim().toLowerCase();
}

export function matchEmployeeToken(emp: EmployeeSource, rawToken: string): boolean {
  const token = normalizeSearchText(rawToken);
  if (!token) return false;

  const kh1 = normalizeSearchText(`${emp.lastNameKh || ''} ${emp.firstNameKh || ''}`);
  const kh2 = normalizeSearchText(`${emp.firstNameKh || ''} ${emp.lastNameKh || ''}`);
  const en1 = normalizeSearchText(`${emp.firstNameEn || ''} ${emp.lastNameEn || ''}`);
  const en2 = normalizeSearchText(`${emp.lastNameEn || ''} ${emp.firstNameEn || ''}`);
  const empId = normalizeSearchText(emp.employeeId || '');
  const cardNo = normalizeSearchText(emp.cardNo || '');
  const natId = normalizeSearchText(emp.nationalId || '');
  const nssf = normalizeSearchText(emp.nssfNo || '');
  const dept = normalizeSearchText(emp.department || '');
  const pos = normalizeSearchText(emp.position || '');

  return (
    kh1.includes(token) ||
    kh2.includes(token) ||
    en1.includes(token) ||
    en2.includes(token) ||
    empId === token ||
    empId.includes(token) ||
    (cardNo.length > 0 && cardNo.includes(token)) ||
    (natId.length > 0 && natId.includes(token)) ||
    (nssf.length > 0 && nssf.includes(token)) ||
    (token.length >= 2 && (dept === token || pos === token))
  );
}

export function matchEmployeesByBulkInput(employees: EmployeeSource[], rawText: string) {
  const tokens = rawText
    .split(/[\n,;|\t]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const matchedIds = new Set<string>();
  const matchedEmployees: EmployeeSource[] = [];
  const unmatchedTokens: string[] = [];

  for (const token of tokens) {
    const cleanToken = normalizeSearchText(token);
    // Prefer exact ID or full name match first
    let found = employees.filter((emp) => {
      const kh1 = normalizeSearchText(`${emp.lastNameKh || ''} ${emp.firstNameKh || ''}`);
      const kh2 = normalizeSearchText(`${emp.firstNameKh || ''} ${emp.lastNameKh || ''}`);
      const en1 = normalizeSearchText(`${emp.firstNameEn || ''} ${emp.lastNameEn || ''}`);
      const empId = normalizeSearchText(emp.employeeId || '');
      const cardNo = normalizeSearchText(emp.cardNo || '');
      const natId = normalizeSearchText(emp.nationalId || '');
      return (
        kh1 === cleanToken ||
        kh2 === cleanToken ||
        en1 === cleanToken ||
        empId === cleanToken ||
        (cardNo && cardNo === cleanToken) ||
        (natId && natId === cleanToken)
      );
    });

    if (found.length === 0) {
      found = employees.filter((emp) => matchEmployeeToken(emp, token));
    }

    if (found.length > 0) {
      for (const emp of found) {
        if (!matchedIds.has(emp.id)) {
          matchedIds.add(emp.id);
          matchedEmployees.push(emp);
        }
      }
    } else {
      unmatchedTokens.push(token);
    }
  }

  return { matchedEmployees, unmatchedTokens, totalTokens: tokens.length };
}

export const MLVT_REASON_PRESETS: Array<{
  key: string;
  labelKh: string;
  labelEn: string;
  text: string;
}> = [
  {
    key: 'ECONOMIC',
    labelKh: 'ការធ្លាក់ចុះការបញ្ជាទិញ (សេដ្ឋកិច្ច)',
    labelEn: 'Drop in Customer Orders',
    text: 'ការធ្លាក់ចុះយ៉ាងគំហុកនៃការបញ្ជាទិញពីអតិថិជនក្រៅប្រទេស និងវិបត្តិទីផ្សារសកល'
  },
  {
    key: 'RAW_MATERIAL',
    labelKh: 'កង្វះវត្ថុធាតុដើម',
    labelEn: 'Raw Material Shortage',
    text: 'កង្វះវត្ថុធាតុដើមសម្រាប់ដំណើរការផលិតកម្ម ដែលបណ្តាលមកពីការយឺតយ៉ាវនៃការដឹកជញ្ជូន និងការផ្គត់ផ្គង់'
  },
  {
    key: 'MACHINERY',
    labelKh: 'ជួសជុលគ្រឿងចក្រ / ថែទាំ',
    labelEn: 'Machinery Repair / Maintenance',
    text: 'ការផ្អាកដំណើរការខ្សែសង្វាក់ផលិតកម្មបណ្តោះអាសន្ន ដើម្បីជួសជុល និងថែទាំគ្រឿងចក្របច្ចេកទេស'
  },
  {
    key: 'TECHNICAL',
    labelKh: 'ការលំបាកផ្នែកបច្ចេកទេស',
    labelEn: 'Technical Difficulties',
    text: 'ការលំបាកផ្នែកបច្ចេកទេស និងការកែសម្រួលខ្សែចង្វាក់ផលិតកម្មឡើងវិញ'
  }
];

export function buildSuspensionReasonParagraph(companyName: string, reasonText: string): string {
  const co = companyName || '[ឈ្មោះក្រុមហ៊ុន/សហគ្រាស]';
  const raw = (reasonText || '[បញ្ជាក់មូលហេតុជាក់លាក់]').trim();
  const hasClosingClause =
    raw.includes('ដែលធ្វើឱ្យក្រុមហ៊ុន') ||
    raw.includes('ពុំអាចដំណើរការផលិតកម្ម');
  const suffix = hasClosingClause
    ? raw.endsWith('។')
      ? ''
      : '។'
    : ' ដែលធ្វើឱ្យក្រុមហ៊ុនពុំអាចដំណើរការផលិតកម្ម/អាជីវកម្មជាប្រក្រតីបាន។';
  return `បច្ចុប្បន្ន ${co} កំពុងជួបប្រទះនូវការលំបាកផ្នែកសេដ្ឋកិច្ច/បច្ចេកទេស ដោយសារ ${raw}${suffix}`;
}

export const DEFAULT_SUSPENSION_ATTACHMENTS = [
  'បញ្ជីឈ្មោះកម្មករនិយោជិតព្យួរការងារ',
  'កំណត់ហេតុប្រជុំព្រមព្រៀងជាមួយកម្មករ/សហជីព',
  'សេចក្តីជូនដំណឹងដល់កម្មករនិយោជិត',
  'ឯកសារភស្តុតាងបញ្ជាក់ពីមូលហេតុព្យួរការងារ'
];

export const SUSPENSION_STATUS_MAP: Record<
  string,
  { labelKh: string; labelEn: string; bg: string; color: string }
> = {
  DRAFT: { labelKh: 'ព្រាងទុក', labelEn: 'Draft', bg: '#f1f5f9', color: '#475569' },
  SUBMITTED: { labelKh: 'បានដាក់ស្នើក្រសួង', labelEn: 'Submitted', bg: '#dbeafe', color: '#1d4ed8' },
  APPROVED: { labelKh: 'ក្រសួងអនុម័ត', labelEn: 'Approved', bg: '#dcfce7', color: '#15803d' },
  COMPLETED: { labelKh: 'បញ្ចប់ការព្យួរ', labelEn: 'Completed', bg: '#ede9fe', color: '#6d28d9' },
  CANCELLED: { labelKh: 'បានបោះបង់', labelEn: 'Cancelled', bg: '#fee2e2', color: '#b91c1c' }
};
