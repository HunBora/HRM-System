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
  nationality?: string | null;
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

export interface MeetingAttendee {
  id: string;
  name: string;
  role: string;
  side: 'EMPLOYER' | 'WORKER';
}

export interface EvidenceFileItem {
  id: string;
  title: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
  uploadedAt: string;
}

export function getDefaultMeetingResolutions(params: {
  totalKh: string;
  femaleKh: string;
  durationLabel: string;
  startStr: string;
  endStr: string;
}): string[] {
  return [
    `ភាគីនិយោជក និងភាគីតំណាងកម្មករនិយោជិត/សហជីព បានពិភាក្សា និងឯកភាពគ្នាព្យួរកិច្ចសន្យាការងារបណ្តោះអាសន្នសម្រាប់កម្មករនិយោជិតចំនួន ${params.totalKh} នាក់ (ស្រី ${params.femaleKh} នាក់) រយៈពេល ${params.durationLabel} ចាប់ពីថ្ងៃទី ${params.startStr} ដល់ថ្ងៃទី ${params.endStr}។`,
    'ក្នុងអំឡុងពេលព្យួរកិច្ចសន្យាការងារ អតីតភាពការងារ និងកិច្ចសន្យាការងាររបស់កម្មករនិយោជិតត្រូវបានរក្សាទុកនៅដដែល ដោយអនុលោមតាមមាត្រា ៧១ នៃច្បាប់ស្តីពីការងារ។',
    'និយោជកត្រូវជូនដំណឹងជាលាយលក្ខណ៍អក្សរដល់កម្មករនិយោជិត និងដាក់សំណើសុំការអនុញ្ញាតពីក្រសួង/មន្ទីរការងារ និងបណ្តុះបណ្តាលវិជ្ជាជីវៈ ព្រមទាំងអនុវត្តលក្ខខណ្ឌ ប.ស.ស. និងប្រាក់ឧបត្ថម្ភ (ប្រសិនបើមាន) តាមបទប្បញ្ញត្តិជាធរមាន។',
    'ក្រោយបញ្ចប់រយៈពេលព្យួរកិច្ចសន្យាការងារ កម្មករនិយោជិតត្រូវត្រឡប់ចូលបំពេញការងារវិញជាធម្មតា ឬអាចទាក់ទងផ្នែកធនធានមនុស្សប្រសិនបើមានការកែប្រែកាលបរិច្ឆេទ។'
  ];
}

export function getDefaultEvidenceSummary(reasonCategory: string, reasonText: string): string {
  const catDescriptions: Record<string, string> = {
    ECONOMIC:
      '១. លិខិត ឬអ៊ីមែលបញ្ជាក់ពីការលុបចោល/ពន្យារពេលការបញ្ជាទិញពីអតិថិជនក្រៅប្រទេស (Buyer PO Cancellation / Postponement)\n២. របាយការណ៍ផែនការផលិតកម្មប្រចាំខែដែលបង្ហាញពីការថយចុះបរិមាណការងារ\n៣. ឯកសារហិរញ្ញវត្ថុ ឬកំណត់ត្រាដំណើរការខ្សែសង្វាក់ផលិតកម្មពាក់ព័ន្ធ',
    RAW_MATERIAL:
      '១. លិខិតជូនដំណឹងពីអ្នកផ្គត់ផ្គង់ស្តីពីការយឺតយ៉ាវការដឹកជញ្ជូនវត្ថុធាតុដើម\n២. របាយការណ៍ស្តុកវត្ថុធាតុដើមក្នុងឃ្លាំងបច្ចុប្បន្ន\n៣. កំណត់ត្រាផែនការផលិតកម្មដែលផ្អាករង់ចាំវត្ថុធាតុដើម',
    MACHINERY:
      '១. របាយការណ៍ត្រួតពិនិត្យបច្ចេកទេសស្តីពីការខូចខាត ឬតម្រូវការថែទាំគ្រឿងចក្រ\n២. វិក្កយបត្រ/កិច្ចសន្យាជួសជុលគ្រឿងចក្រ និងរូបភាពជាក់ស្តែង\n៣. ផែនការជួសជុល និងកាលវិភាគដំណើរការផលិតកម្មឡើងវិញ',
    TECHNICAL:
      '១. របាយការណ៍បច្ចេកទេសស្តីពីការកែសម្រួលខ្សែចង្វាក់ផលិតកម្ម\n២. កាលវិភាគអនុវត្តការកែលម្អបច្ចេកទេស និងសុវត្ថិភាពរោងចក្រ',
  };
  const list = catDescriptions[reasonCategory] || catDescriptions.ECONOMIC;
  return `មូលហេតុស្នើសុំព្យួរការងារ៖ ${reasonText || '---'}\n\nបញ្ជីឯកសារភស្តុតាងភ្ជាប់៖\n${list}`;
}

export function getEnglishReasonClause(reasonCategory?: string, reasonText?: string): string {
  const map: Record<string, string> = {
    ECONOMIC: 'a sharp drop in customer orders from abroad and global market difficulties',
    RAW_MATERIAL: 'a shortage of raw materials required for production due to supply chain delays',
    MACHINERY: 'a temporary production line halt for urgent machinery repair and technical maintenance',
    TECHNICAL: 'technical difficulties and production line restructuring requirements',
  };
  if (reasonCategory && map[reasonCategory]) return map[reasonCategory];
  const r = (reasonText || '').trim();
  if (r.includes('វត្ថុធាតុដើម')) return map.RAW_MATERIAL;
  if (r.includes('គ្រឿងចក្រ')) return map.MACHINERY;
  if (r.includes('បច្ចេកទេស')) return map.TECHNICAL;
  return map.ECONOMIC;
}

export function buildSuspensionReasonParagraphEn(
  companyName: string,
  reasonCategory?: string,
  reasonText?: string
): string {
  const co = companyName || '[Company / Enterprise Name]';
  const clause = getEnglishReasonClause(reasonCategory, reasonText);
  return `Currently, ${co} is experiencing economic/technical difficulties due to ${clause}, preventing the enterprise from operating production/business normally.`;
}

export function formatDurationEn(startDateStr: string, endDateStr: string): string {
  const calc = calculateSuspensionDuration(startDateStr, endDateStr);
  if (calc.days <= 0) return '........ Month(s) / Day(s)';
  if (calc.days >= 28 && calc.days <= 31) return `01 Month (${calc.days} days)`;
  if (calc.days >= 58 && calc.days <= 62) return `02 Months (${calc.days} days)`;
  if (calc.days > 31) {
    const m = Math.floor(calc.days / 30);
    const rem = calc.days % 30;
    return rem > 0
      ? `${String(m).padStart(2, '0')} Month(s) ${rem} day(s) (${calc.days} days)`
      : `${String(m).padStart(2, '0')} Month(s) (${calc.days} days)`;
  }
  return `${calc.days} Day(s)`;
}

export function translateAttachmentEn(att: string): string {
  const t = att.trim();
  if (t.includes('បញ្ជីឈ្មោះ')) return 'List of employees proposed for suspension';
  if (t.includes('កំណត់ហេតុប្រជុំ')) return 'Minutes of agreement meeting with workers / union';
  if (t.includes('សេចក្តីជូនដំណឹង')) return 'Notice to employees';
  if (t.includes('ភស្តុតាង')) return 'Supporting evidence of reasons for suspension';
  return 'Supporting attachment';
}

export function getDefaultMeetingResolutionsEn(params: {
  total: number;
  female: number;
  durationEn: string;
  startEn: string;
  endEn: string;
}): string[] {
  return [
    `The Employer and Workers/Union Representatives discussed and mutually agreed to temporarily suspend employment contracts for ${params.total} employee(s) (${params.female} female) for ${params.durationEn} from ${params.startEn} to ${params.endEn}.`,
    'During the suspension period, seniority and employment contracts of the affected employees shall remain intact pursuant to Article 71 of the Cambodian Labour Law.',
    'The Employer shall issue written notice to employees, submit the suspension request to the Ministry/Department of Labour and Vocational Training, and fulfill applicable NSSF and allowance obligations.',
    'Upon completion of the suspension period, employees shall return to work normally or follow further instructions from HR/Administration.',
  ];
}
