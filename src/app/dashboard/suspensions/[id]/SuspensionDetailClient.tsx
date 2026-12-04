'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import * as XLSX from 'xlsx';
import Swal from 'sweetalert2';
import {
  EmployeeSource,
  SuspensionEmployeeRow,
  calculateSuspensionDuration,
  computeWorkerCounts,
  DEFAULT_SUSPENSION_ATTACHMENTS,
  employeeToSuspensionRow,
  formatKhmerDateParts,
  getEmployeeDisplayNameKh,
  matchEmployeeToken,
  MLVT_REASON_PRESETS,
  SUSPENSION_STATUS_MAP,
  toKhmerDigits,
  buildSuspensionReasonParagraph,
  buildSuspensionReasonParagraphEn,
  formatDateDDMMYYYY,
  formatDurationEn,
  translateAttachmentEn,
  MeetingAttendee,
  EvidenceFileItem,
} from '@/lib/suspensionUtils';
import { generateSuspensionDocxBlob } from '@/lib/suspensionDocx';
import {
  PersonAutoFillSelect,
  SuspensionEmployeePicker,
} from '@/components/SuspensionEmployeePicker';
import { SuspensionDossierSheets } from '@/components/SuspensionDossierSheets';

function safeParseJsonArray<T>(raw: string | null | undefined, fallback: T[]): T[] {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function toInputDate(val: string | Date | null | undefined): string {
  if (!val) return new Date().toISOString().split('T')[0];
  const d = new Date(val);
  if (isNaN(d.getTime())) return new Date().toISOString().split('T')[0];
  return d.toISOString().split('T')[0];
}

function KhmerOrnamentDivider() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', margin: '3px auto 8px auto' }}>
      <svg width="130" height="14" viewBox="0 0 130 14" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M2 7H48" stroke="#0f172a" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M82 7H128" stroke="#0f172a" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M54 7C57 3 61 2 65 7C69 2 73 3 76 7C73 11 69 12 65 7C61 12 57 11 54 7Z" stroke="#0f172a" strokeWidth="1.2" fill="#0f172a" fillOpacity="0.12" />
        <circle cx="65" cy="7" r="2" fill="#0f172a" />
      </svg>
    </div>
  );
}

export default function SuspensionDetailClient({
  initialSuspension,
  employees,
  settings,
}: {
  initialSuspension: any;
  employees: EmployeeSource[];
  settings?: any;
  userRole?: string;
}) {
  const [record, setRecord] = useState(initialSuspension);
  const [isEditMode, setIsEditMode] = useState(false);
  const [showAutoTickDrawer, setShowAutoTickDrawer] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isExportingDocx, setIsExportingDocx] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // Editable Fields
  const [companyName, setCompanyName] = useState<string>(initialSuspension.companyName || settings?.companyName || '');
  const [letterNo, setLetterNo] = useState<string>(initialSuspension.letterNo || initialSuspension.refNo || '');
  const [companyAddress, setCompanyAddress] = useState<string>(initialSuspension.companyAddress || '');
  const [enterpriseRegNo, setEnterpriseRegNo] = useState<string>(initialSuspension.enterpriseRegNo || '');
  const [enterpriseRegDate, setEnterpriseRegDate] = useState<string>(initialSuspension.enterpriseRegDate || '');
  const [meetingMinutesDate, setMeetingMinutesDate] = useState<string>(initialSuspension.meetingMinutesDate || '');

  const [recipientType, setRecipientType] = useState<string>(initialSuspension.recipientType || 'MINISTER');
  const [provinceName, setProvinceName] = useState<string>(initialSuspension.provinceName || '');

  const [representativeName, setRepresentativeName] = useState<string>(initialSuspension.representativeName || '');
  const [representativeRole, setRepresentativeRole] = useState<string>(initialSuspension.representativeRole || '');
  const [reasonCategory, setReasonCategory] = useState<string>(initialSuspension.reasonCategory || 'ECONOMIC');
  const [reasonText, setReasonText] = useState<string>(initialSuspension.reasonText || '');

  const [startDate, setStartDate] = useState<string>(toInputDate(initialSuspension.startDate));
  const [endDate, setEndDate] = useState<string>(toInputDate(initialSuspension.endDate));
  const [durationLabel, setDurationLabel] = useState<string>(initialSuspension.durationLabel || '');

  const [attachments, setAttachments] = useState<string[]>(
    safeParseJsonArray<string>(initialSuspension.attachmentsJson, DEFAULT_SUSPENSION_ATTACHMENTS)
  );

  const [signLocation, setSignLocation] = useState<string>(initialSuspension.signLocation || 'រាជធានីភ្នំពេញ');
  const [signDate, setSignDate] = useState<string>(toInputDate(initialSuspension.signDate));
  const [signatoryTitle, setSignatoryTitle] = useState<string>(
    initialSuspension.signatoryTitle || 'នាយកក្រុមហ៊ុន / តំណាងនិយោជក'
  );
  const [signatoryName, setSignatoryName] = useState<string>(initialSuspension.signatoryName || '');

  const [unionRepTitle, setUnionRepTitle] = useState<string>(
    initialSuspension.unionRepTitle || 'តំណាងកម្មករនិយោជិត / សហជីព'
  );
  const [unionRepName, setUnionRepName] = useState<string>(initialSuspension.unionRepName || '');
  const [preparerTitle, setPreparerTitle] = useState<string>(
    initialSuspension.preparerTitle || 'ប្រធានផ្នែករដ្ឋបាល / ធនធានមនុស្ស'
  );
  const [preparerName, setPreparerName] = useState<string>(initialSuspension.preparerName || '');

  const [rows, setRows] = useState<SuspensionEmployeeRow[]>(
    safeParseJsonArray<SuspensionEmployeeRow>(initialSuspension.employeesJson, [])
  );

  // Custom paragraph overrides (optional free-edit mode)
  const [useCustomParagraphs, setUseCustomParagraphs] = useState<boolean>(
    Boolean(
      initialSuspension.customSubject ||
        initialSuspension.customIntro ||
        initialSuspension.customBodyReason ||
        initialSuspension.customBodyRequest ||
        initialSuspension.customClosing
    )
  );
  const [customSubject, setCustomSubject] = useState<string>(initialSuspension.customSubject || '');
  const [customIntro, setCustomIntro] = useState<string>(initialSuspension.customIntro || '');
  const [customBodyReason, setCustomBodyReason] = useState<string>(initialSuspension.customBodyReason || '');
  const [customBodyRequest, setCustomBodyRequest] = useState<string>(initialSuspension.customBodyRequest || '');
  const [customClosing, setCustomClosing] = useState<string>(initialSuspension.customClosing || '');

  // Fit Page Setup Options
  const [page2Orientation, setPage2Orientation] = useState<'landscape' | 'portrait'>(
    initialSuspension.page2Orientation === 'portrait' ? 'portrait' : 'landscape'
  );
  const [rowsPerPage, setRowsPerPage] = useState<number>(initialSuspension.rowsPerPage || 10);
  const [padEmptyToTen, setPadEmptyToTen] = useState<boolean>(true);
  const [fitScale, setFitScale] = useState<number>(1);
  const [fontFamilyMode, setFontFamilyMode] = useState<'siemreap' | 'battambang' | 'noto'>('siemreap');
  const [fontSizePt, setFontSizePt] = useState<number>(10.5);
  const [langMode, setLangMode] = useState<'bilingual' | 'khmer'>('bilingual');
  const [status, setStatus] = useState<string>(initialSuspension.status || 'DRAFT');
  const [activeDocTab, setActiveDocTab] = useState<'ALL' | 'LETTER' | 'LIST' | 'MINUTES' | 'NOTICE' | 'EVIDENCE'>('ALL');

  // Dossier Attachment 2: Meeting Minutes
  const [meetingLocation, setMeetingLocation] = useState<string>(
    initialSuspension.meetingLocation || initialSuspension.companyAddress || 'បន្ទប់ប្រជុំរោងចក្រ'
  );
  const [meetingTime, setMeetingTime] = useState<string>(initialSuspension.meetingTime || '០៩:០០ ព្រឹក');
  const [meetingAttendees, setMeetingAttendees] = useState<MeetingAttendee[]>(() => {
    const parsed = safeParseJsonArray<MeetingAttendee>(initialSuspension.meetingAttendeesJson, []);
    if (parsed.length > 0) return parsed;
    return [
      {
        id: 'att-1',
        name: initialSuspension.representativeName || 'តំណាងនិយោជក',
        role: initialSuspension.representativeRole || 'នាយកក្រុមហ៊ុន / តំណាងនិយោជក',
        side: 'EMPLOYER',
      },
      {
        id: 'att-2',
        name: initialSuspension.preparerName || 'ប្រធានផ្នែកធនធានមនុស្ស',
        role: initialSuspension.preparerTitle || 'ប្រធានផ្នែករដ្ឋបាល / ធនធានមនុស្ស',
        side: 'EMPLOYER',
      },
      {
        id: 'att-3',
        name: initialSuspension.unionRepName || 'តំណាងកម្មករនិយោជិត / សហជីព',
        role: initialSuspension.unionRepTitle || 'តំណាងកម្មករនិយោជិត / សហជីព',
        side: 'WORKER',
      },
    ];
  });
  const [meetingAllowanceNote, setMeetingAllowanceNote] = useState<string>(
    initialSuspension.meetingAllowanceNote || ''
  );
  const [meetingResolutions, setMeetingResolutions] = useState<string[]>(
    safeParseJsonArray<string>(initialSuspension.meetingResolutionsJson, [])
  );

  // Dossier Attachment 3: Notice to Workers
  const [noticeRefNo, setNoticeRefNo] = useState<string>(initialSuspension.noticeRefNo || '');
  const [noticeDate, setNoticeDate] = useState<string>(
    toInputDate(initialSuspension.noticeDate || initialSuspension.signDate)
  );
  const [noticeBodyExtra, setNoticeBodyExtra] = useState<string>(
    initialSuspension.noticeBodyExtra || ''
  );

  // Dossier Attachment 4: Supporting Evidence
  const [evidenceSummary, setEvidenceSummary] = useState<string>(
    initialSuspension.evidenceSummary || ''
  );
  const [evidenceFiles, setEvidenceFiles] = useState<EvidenceFileItem[]>(
    safeParseJsonArray<EvidenceFileItem>(initialSuspension.evidenceFilesJson, [])
  );

  const bodyFontCss =
    fontFamilyMode === 'battambang'
      ? "'Khmer OS Battambang', 'Battambang', 'Times New Roman', serif"
      : fontFamilyMode === 'noto'
      ? "'Noto Sans Khmer', 'Inter', sans-serif"
      : "'Khmer OS Siemreap', 'Siemreap', 'Times New Roman', serif";

  const moulFontCss = "'Khmer OS Muol Light', 'Moul', serif";
  const isBi = langMode === 'bilingual';
  const bodyPx = Number((fontSizePt * 1.3333 * fitScale).toFixed(2));
  const letterPx = isBi ? Number((bodyPx * 0.92).toFixed(2)) : bodyPx;
  const enPx = Number((bodyPx * 0.8).toFixed(2));
  const enStyle: React.CSSProperties = {
    fontFamily: "'Times New Roman', Georgia, serif",
    fontSize: `${enPx}px`,
    color: '#334155',
    lineHeight: 1.35,
    marginTop: '1px',
  };
  const tablePx = Number(((fontSizePt - 1.5) * 1.3333 * fitScale).toFixed(2));

  // Inline row autocomplete search state
  const [activeRowSearchIdx, setActiveRowSearchIdx] = useState<number | null>(null);

  const durationCalc = useMemo(() => calculateSuspensionDuration(startDate, endDate), [startDate, endDate]);
  const effectiveDuration = durationLabel.trim() || durationCalc.labelKh;
  const counts = useMemo(() => computeWorkerCounts(rows), [rows]);

  const totalKh = toKhmerDigits(counts.totalWorkers);
  const femaleKh = toKhmerDigits(counts.femaleWorkers);
  const maleKh = toKhmerDigits(counts.maleWorkers);

  const startParts = useMemo(() => formatKhmerDateParts(startDate), [startDate]);
  const endParts = useMemo(() => formatKhmerDateParts(endDate), [endDate]);
  const signParts = useMemo(() => formatKhmerDateParts(signDate), [signDate]);

  const recipientFullDisplay =
    recipientType === 'PROVINCIAL_DEPT'
      ? `លោកប្រធានមន្ទីរការងារ និងបណ្តុះបណ្តាលវិជ្ជាជីវៈ រាជធានី/ខេត្ត ${provinceName || '.............................'}`
      : 'ឯកឧត្តមរដ្ឋមន្ត្រីក្រសួងការងារ និងបណ្តុះបណ្តាលវិជ្ជាជីវៈ';

  const recipientSubHint =
    recipientType === 'MINISTER'
      ? '(ឬ លោកប្រធានមន្ទីរការងារ និងបណ្តុះបណ្តាលវិជ្ជាជីវៈ រាជធានី/ខេត្ត.............................)'
      : '';

  const recipientShort =
    recipientType === 'PROVINCIAL_DEPT' ? 'លោកប្រធានមន្ទីរ' : 'ឯកឧត្តមរដ្ឋមន្ត្រី';

  const defaultSubject = `សំណើសុំព្យួរកិច្ចសន្យាការងាររបស់កម្មករនិយោជិតចំនួន ${
    counts.totalWorkers > 0 ? totalKh : '............'
  } នាក់ (ស្រី ${counts.totalWorkers > 0 ? femaleKh : '............'} នាក់)។`;

  const defaultIntro = `សេចក្តីដូចមានចែងក្នុងកម្មវត្ថុ និងយោងខាងលើ ខ្ញុំបាទ/នាងខ្ញុំឈ្មោះ ${
    representativeName || '............................................'
  } តួនាទីជា ${
    representativeRole || '............................................'
  } តំណាងឱ្យ ${companyName || '[ឈ្មោះក្រុមហ៊ុន/សហគ្រាស]'} ដែលមានទីតាំងស្ថិតនៅ ${
    companyAddress || '....................................................................................................................'
  } សូមគោរពជម្រាបជូន ${recipientShort} មេត្តាជ្រាបថា៖`;

  const defaultReason = buildSuspensionReasonParagraph(companyName, reasonText);

  const defaultRequest = `អាស្រ័យហេតុនេះ សូម ${recipientShort} មេត្តាពិនិត្យ និងអនុញ្ញាតឱ្យក្រុមហ៊ុនព្យួរកិច្ចសន្យាការងាររបស់កម្មករនិយោជិតចំនួន ${
    counts.totalWorkers > 0 ? totalKh : '............'
  } នាក់ (ស្រី ${counts.totalWorkers > 0 ? femaleKh : '............'} នាក់) សម្រាប់រយៈពេល ${
    effectiveDuration
  } (មិនលើសពី ២ ខែ) ចាប់ពីថ្ងៃទី ${startParts.dayKh} ខែ ${startParts.monthKh} ឆ្នាំ ${startParts.yearKh} រហូតដល់ថ្ងៃទី ${endParts.dayKh} ខែ ${endParts.monthKh} ឆ្នាំ ${endParts.yearKh} ដោយរក្សាទុកអតីតភាពការងាររបស់កម្មករនិយោជិតនៅដដែល និងអនុវត្តតាមលក្ខខណ្ឌច្បាប់ស្តីពីការងារ (ដូចមានបញ្ជីឈ្មោះភ្ជាប់មកជាមួយ)។`;

  const defaultClosing = `សូម ${recipientShort} មេត្តាពិនិត្យ និងសម្រេចដោយសេចក្តីអនុគ្រោះ។`;

  // Paginate Page 2+ employee table cleanly
  const paginatedPages = useMemo(() => {
    const baseList = [...rows];
    if (padEmptyToTen && baseList.length < 10) {
      while (baseList.length < 10) {
        baseList.push({
          rowId: `pad-${baseList.length}`,
          employeeId: '',
          fullName: '',
          gender: '',
          dob: '',
          nationalId: '',
          nssfNo: '',
          workBookNo: '',
          positionDept: '',
          hireDate: '',
          duration: '',
          note: '',
        });
      }
    }
    const perPage = rowsPerPage >= 999 ? Math.max(baseList.length, 10) : Math.max(1, rowsPerPage);
    const pages: Array<{ items: Array<{ row: SuspensionEmployeeRow; globalIndex: number }> }> = [];
    for (let i = 0; i < baseList.length; i += perPage) {
      pages.push({
        items: baseList.slice(i, i + perPage).map((row, offset) => ({
          row,
          globalIndex: i + offset,
        })),
      });
    }
    if (pages.length === 0) {
      pages.push({ items: [] });
    }
    return pages;
  }, [rows, rowsPerPage, padEmptyToTen]);

  const handleUpdateRowField = (globalIdx: number, field: keyof SuspensionEmployeeRow, value: string) => {
    setRows((prev) => {
      const next = [...prev];
      while (next.length <= globalIdx) {
        next.push({
          rowId: `new-${next.length}-${Date.now()}`,
          employeeId: '',
          fullName: '',
          gender: '',
          dob: '',
          nationalId: '',
          nssfNo: '',
          workBookNo: '',
          positionDept: '',
          hireDate: '',
          duration: effectiveDuration,
          note: '',
        });
      }
      next[globalIdx] = { ...next[globalIdx], [field]: value };
      return next;
    });
  };

  const handleAutoFillRowByEmployee = (globalIdx: number, emp: EmployeeSource) => {
    const filled = employeeToSuspensionRow(emp, effectiveDuration);
    setRows((prev) => {
      const next = [...prev];
      while (next.length <= globalIdx) {
        next.push({
          rowId: `new-${next.length}-${Date.now()}`,
          employeeId: '',
          fullName: '',
          gender: '',
          dob: '',
          nationalId: '',
          nssfNo: '',
          workBookNo: '',
          positionDept: '',
          hireDate: '',
          duration: effectiveDuration,
          note: '',
        });
      }
      next[globalIdx] = filled;
      return next;
    });
    setActiveRowSearchIdx(null);
  };

  const handleAddEmptyRow = () => {
    setRows((prev) => [
      ...prev,
      {
        rowId: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        employeeId: '',
        fullName: '',
        gender: 'ស្រី',
        dob: '',
        nationalId: '',
        nssfNo: '',
        workBookNo: '',
        positionDept: '',
        hireDate: '',
        duration: effectiveDuration,
        note: '',
      },
    ]);
  };

  const handleRemoveRow = (globalIdx: number) => {
    setRows((prev) => prev.filter((_, idx) => idx !== globalIdx));
  };

  const handleSyncDurations = () => {
    setRows((prev) => prev.map((r) => ({ ...r, duration: effectiveDuration })));
  };

  const handleSaveChanges = async () => {
    setIsSaving(true);
    try {
      const payload = {
        companyName,
        letterNo,
        companyAddress,
        enterpriseRegNo,
        enterpriseRegDate,
        meetingMinutesDate,
        recipientType,
        recipientTitle: recipientFullDisplay,
        provinceName,
        representativeName,
        representativeRole,
        reasonCategory,
        reasonText,
        startDate,
        endDate,
        durationLabel: effectiveDuration,
        attachments,
        signLocation,
        signDate,
        signatoryTitle,
        signatoryName,
        unionRepTitle,
        unionRepName,
        preparerTitle,
        preparerName,
        employees: rows,
        customSubject: useCustomParagraphs ? customSubject : null,
        customIntro: useCustomParagraphs ? customIntro : null,
        customBodyReason: useCustomParagraphs ? customBodyReason : null,
        customBodyRequest: useCustomParagraphs ? customBodyRequest : null,
        customClosing: useCustomParagraphs ? customClosing : null,
        page2Orientation,
        rowsPerPage,
        meetingLocation,
        meetingTime,
        meetingAttendees,
        meetingAllowanceNote,
        meetingResolutions,
        noticeRefNo,
        noticeDate,
        noticeBodyExtra,
        evidenceSummary,
        evidenceFiles,
        status,
      };

      const res = await fetch(`/api/suspensions/${record.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'បរាជ័យក្នុងការរក្សាទុក');
      }

      const data = await res.json();
      setRecord(data.suspension);
      setIsEditMode(false);
      setSaveNotice('✓ បានរក្សាទុកទម្រង់ព្យួរការងារដោយជោគជ័យ!');
      setTimeout(() => setSaveNotice(null), 4000);
    } catch (err: any) {
      Swal.fire({ icon: 'error', title: 'Error', text: err.message });
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportWord = async () => {
    setIsExportingDocx(true);
    try {
      const blob = await generateSuspensionDocxBlob({
        refNo: record.refNo,
        letterNo,
        companyName,
        companyAddress,
        enterpriseRegNo,
        enterpriseRegDate,
        meetingMinutesDate,
        recipientType,
        recipientTitle: recipientFullDisplay,
        provinceName,
        representativeName,
        representativeRole,
        reasonText,
        startDate,
        endDate,
        durationLabel: effectiveDuration,
        attachments,
        signLocation,
        signDate,
        signatoryTitle,
        signatoryName,
        unionRepTitle,
        unionRepName,
        preparerTitle,
        preparerName,
        employees: rows,
        page2Orientation,
        fontFamilyMode,
        fontSizePt,
        langMode,
        reasonCategory,
        customSubject: useCustomParagraphs ? customSubject : undefined,
        customIntro: useCustomParagraphs ? customIntro : undefined,
        customBodyReason: useCustomParagraphs ? customBodyReason : undefined,
        customBodyRequest: useCustomParagraphs ? customBodyRequest : undefined,
        customClosing: useCustomParagraphs ? customClosing : undefined,
        includeDossierPack: true,
        meetingLocation,
        meetingTime,
        meetingAttendees,
        meetingAllowanceNote,
        meetingResolutions,
        noticeRefNo,
        noticeDate,
        noticeBodyExtra,
        evidenceSummary,
        evidenceFiles,
      });

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `MLVT_Suspension_${record.refNo}.docx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      console.error(err);
      Swal.fire({ icon: 'error', title: 'Export Word Failed', text: err.message });
    } finally {
      setIsExportingDocx(false);
    }
  };

  const handleExportPdf = async () => {
    const wasEditMode = isEditMode;
    if (wasEditMode) {
      setIsEditMode(false);
      await new Promise((r) => setTimeout(r, 120));
    }

    setIsExportingPdf(true);
    try {
      const html2canvas = (await import('html2canvas')).default;
      const { jsPDF } = await import('jspdf');

      const pageElements = Array.from(
        document.querySelectorAll('.suspension-print-sheet')
      ) as HTMLElement[];

      if (pageElements.length === 0) throw new Error('Printable pages not found');

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      for (let i = 0; i < pageElements.length; i++) {
        const el = pageElements[i];
        const isLandscapeSheet = el.dataset.orientation === 'landscape';

        const canvas = await html2canvas(el, {
          scale: 2.5,
          useCORS: true,
          backgroundColor: '#ffffff',
        });

        const pageW = isLandscapeSheet ? 297 : 210;
        const pageH = isLandscapeSheet ? 210 : 297;

        if (i > 0) {
          pdf.addPage('a4', isLandscapeSheet ? 'landscape' : 'portrait');
        }

        const ratio = Math.min(pageW / canvas.width, pageH / canvas.height);
        const renderW = canvas.width * ratio;
        const renderH = canvas.height * ratio;
        const offsetX = (pageW - renderW) / 2;
        const offsetY = 0;

        pdf.addImage(
          canvas.toDataURL('image/png'),
          'PNG',
          offsetX,
          offsetY,
          renderW,
          renderH
        );
      }

      pdf.save(`MLVT_Suspension_${record.refNo}.pdf`);
    } catch (err: any) {
      console.error(err);
      Swal.fire({ icon: 'error', title: 'Export PDF Failed', text: err.message });
    } finally {
      setIsExportingPdf(false);
      if (wasEditMode) setIsEditMode(true);
    }
  };

  const handleExportExcel = () => {
    try {
      const exportRows = rows.map((r, idx) => ({
        'ល.រ (No)': idx + 1,
        'គោត្តនាម និងនាម (Full Name)': r.fullName,
        'ភេទ (Gender)': r.gender,
        'ថ្ងៃខែឆ្នាំកំណើត (DOB)': r.dob,
        'លេខអត្តសញ្ញាណប័ណ្ណ/លិខិតឆ្លងដែន': r.nationalId,
        'លេខបណ្ណ ប.ស.ស. (NSSF)': r.nssfNo,
        'លេខអត្តសញ្ញាណការងារ (ID)': r.workBookNo || r.employeeId,
        'តួនាទី / ផ្នែក (Position / Dept)': r.positionDept,
        'ថ្ងៃខែឆ្នាំចូលធ្វើការ (Hire Date)': r.hireDate,
        'រយៈពេលព្យួរ (Duration)': r.duration || effectiveDuration,
        'កំណត់សម្គាល់ (Note)': r.note,
      }));

      exportRows.push({
        'ល.រ (No)': '' as any,
        'គោត្តនាម និងនាម (Full Name)': 'សរុបរួម (Total)',
        'ភេទ (Gender)': `${counts.totalWorkers} នាក់`,
        'ថ្ងៃខែឆ្នាំកំណើត (DOB)': `ស្រី: ${counts.femaleWorkers} នាក់`,
        'លេខអត្តសញ្ញាណប័ណ្ណ/លិខិតឆ្លងដែន': `ប្រុស: ${counts.maleWorkers} នាក់`,
        'លេខបណ្ណ ប.ស.ស. (NSSF)': '',
        'លេខអត្តសញ្ញាណការងារ (ID)': '',
        'តួនាទី / ផ្នែក (Position / Dept)': '',
        'ថ្ងៃខែឆ្នាំចូលធ្វើការ (Hire Date)': '',
        'រយៈពេលព្យួរ (Duration)': effectiveDuration,
        'កំណត់សម្គាល់ (Note)': '',
      });

      const ws = XLSX.utils.json_to_sheet(exportRows);
      ws['!cols'] = [
        { wch: 8 },
        { wch: 26 },
        { wch: 10 },
        { wch: 16 },
        { wch: 22 },
        { wch: 18 },
        { wch: 16 },
        { wch: 28 },
        { wch: 16 },
        { wch: 18 },
        { wch: 18 },
      ];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'MLVT Suspension List');
      XLSX.writeFile(wb, `MLVT_Suspension_List_${record.refNo}.xlsx`);
    } catch (err: any) {
      Swal.fire({ icon: 'error', title: 'Export Excel Failed', text: err.message });
    }
  };

  const handlePrint = async () => {
    if (isEditMode) {
      setIsEditMode(false);
      await new Promise((r) => setTimeout(r, 120));
    }
    window.print();
  };

  const statusConf = SUSPENSION_STATUS_MAP[status] || SUSPENSION_STATUS_MAP.DRAFT;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxWidth: '1320px', margin: '0 auto', padding: '12px' }}>
      {/* Exact Fit-Page Print & Table Reset CSS */}
      <style>{`
        #suspension-official-doc table {
          border-collapse: collapse !important;
          width: 100% !important;
        }
        #suspension-official-doc .mlvt-grid-table th,
        #suspension-official-doc .mlvt-grid-table td {
          border: 1px solid #1e293b !important;
          padding: 4px 5px !important;
          line-height: 1.38 !important;
          background-color: transparent !important;
          color: #0f172a !important;
          font-size: ${tablePx}px !important;
          font-family: ${bodyFontCss} !important;
        }
        #suspension-official-doc .mlvt-grid-table th {
          background-color: #f1f5f9 !important;
          font-weight: 700 !important;
          text-align: center !important;
          font-size: ${Math.max(10.5, tablePx - 0.5)}px !important;
        }
        #suspension-official-doc .mlvt-grid-table tbody tr:hover {
          background-color: rgba(239, 246, 255, 0.35) !important;
          transform: none !important;
        }
        #suspension-official-doc .mlvt-borderless-table td,
        #suspension-official-doc .mlvt-borderless-table th {
          border: none !important;
          padding: 2px 4px !important;
          background: transparent !important;
          color: #0f172a !important;
          font-size: inherit !important;
          line-height: inherit !important;
          vertical-align: top !important;
          font-family: inherit !important;
        }
        #suspension-official-doc .mlvt-borderless-table tbody tr:nth-child(even) {
          background: transparent !important;
        }

        @page {
          size: A4 portrait;
          margin: 0;
        }
        @page landscapeSheet {
          size: A4 landscape;
          margin: 0;
        }

        @media print {
          body * {
            visibility: hidden !important;
          }
          .no-print, .no-print * {
            display: none !important;
          }
          #suspension-official-doc, #suspension-official-doc * {
            visibility: visible !important;
          }
          #suspension-official-doc {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            background: #ffffff !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          .suspension-canvas-bg {
            background: #ffffff !important;
            padding: 0 !important;
            border-radius: 0 !important;
          }
          .suspension-print-sheet {
            box-shadow: none !important;
            margin: 0 !important;
            border: none !important;
            break-after: page !important;
            page-break-after: always !important;
          }
          .suspension-print-sheet:last-child {
            break-after: auto !important;
            page-break-after: auto !important;
          }
          .suspension-sheet-landscape {
            page: landscapeSheet;
            width: 297mm !important;
            min-height: 209mm !important;
          }
          .suspension-sheet-portrait {
            page: auto;
            width: 210mm !important;
            min-height: 296mm !important;
          }
        }
      `}</style>

      {/* Top Toolbar */}
      <div
        className="no-print"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px',
          backgroundColor: '#ffffff',
          padding: '14px 18px',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 2px 6px rgba(0,0,0,0.04)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <Link
            href="/dashboard/suspensions"
            style={{
              padding: '7px 12px',
              backgroundColor: '#f1f5f9',
              borderRadius: '7px',
              color: '#334155',
              fontSize: '12px',
              fontWeight: 700,
            }}
          >
            ← ត្រឡប់ក្រោយ
          </Link>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0, color: '#0f172a' }} className="kh-text">
                ទម្រង់ព្យួរការងារ៖ {letterNo || record.refNo}
              </h1>
              <span
                style={{
                  backgroundColor: statusConf.bg,
                  color: statusConf.color,
                  padding: '2px 8px',
                  borderRadius: '12px',
                  fontSize: '11px',
                  fontWeight: 700,
                }}
              >
                {statusConf.labelKh}
              </span>
              <span
                style={{
                  backgroundColor: '#eff6ff',
                  color: '#1d4ed8',
                  padding: '2px 8px',
                  borderRadius: '12px',
                  fontSize: '11px',
                  fontWeight: 700,
                }}
              >
                👥 សរុប {totalKh} នាក់ (ស្រី {femaleKh} / ប្រុស {maleKh})
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}>
          {/* Language Mode Toggle (2 ភាសា ខ្មែរលើ / ខ្មែរសុទ្ធ) */}
          <div style={{ display: 'flex', backgroundColor: '#f1f5f9', padding: '3px', borderRadius: '8px', gap: '2px' }}>
            <button
              type="button"
              onClick={() => setLangMode('bilingual')}
              style={{
                padding: '5px 10px',
                borderRadius: '6px',
                backgroundColor: langMode === 'bilingual' ? '#1e40af' : 'transparent',
                color: langMode === 'bilingual' ? '#ffffff' : '#475569',
                fontSize: '11.5px',
                fontWeight: 700,
              }}
            >
              🌐 ២ ភាសា (ខ្មែរលើ / EN)
            </button>
            <button
              type="button"
              onClick={() => setLangMode('khmer')}
              style={{
                padding: '5px 10px',
                borderRadius: '6px',
                backgroundColor: langMode === 'khmer' ? '#1e40af' : 'transparent',
                color: langMode === 'khmer' ? '#ffffff' : '#475569',
                fontSize: '11.5px',
                fontWeight: 700,
              }}
            >
              🇰🇭 ខ្មែរសុទ្ធ
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAutoTickDrawer(!showAutoTickDrawer)}
            style={{
              padding: '8px 12px',
              backgroundColor: showAutoTickDrawer ? '#0f766e' : '#f0fdfa',
              color: showAutoTickDrawer ? '#ffffff' : '#0f766e',
              border: '1px solid #99f6e4',
              borderRadius: '7px',
              fontWeight: 700,
              fontSize: '12px',
            }}
          >
            ☑️ Auto-Tick បុគ្គលិក ({rows.length})
          </button>

          <button
            type="button"
            onClick={() => setIsEditMode(!isEditMode)}
            style={{
              padding: '8px 13px',
              backgroundColor: isEditMode ? '#f59e0b' : '#f8fafc',
              color: isEditMode ? '#ffffff' : '#0f172a',
              border: isEditMode ? 'none' : '1px solid #cbd5e1',
              borderRadius: '7px',
              fontWeight: 700,
              fontSize: '12px',
            }}
          >
            {isEditMode ? '👁️ មើលទម្រង់ពុម្ព (Preview)' : '✏️ កែប្រែផ្ទាល់ (Edit Form)'}
          </button>

          <button
            type="button"
            onClick={handleExportWord}
            disabled={isExportingDocx}
            style={{
              padding: '8px 12px',
              backgroundColor: '#0284c7',
              color: '#ffffff',
              borderRadius: '7px',
              fontWeight: 700,
              fontSize: '12px',
            }}
          >
            {isExportingDocx ? 'កំពុងបង្កើត Word...' : '📝 Word (.docx)'}
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            disabled={isExportingPdf}
            style={{
              padding: '8px 12px',
              backgroundColor: '#dc2626',
              color: '#ffffff',
              borderRadius: '7px',
              fontWeight: 700,
              fontSize: '12px',
            }}
          >
            {isExportingPdf ? 'កំពុងបង្កើត PDF...' : '📄 PDF (Fit Page)'}
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            style={{
              padding: '8px 12px',
              backgroundColor: '#16a34a',
              color: '#ffffff',
              borderRadius: '7px',
              fontWeight: 700,
              fontSize: '12px',
            }}
          >
            📊 Excel (.xlsx)
          </button>

          <button
            type="button"
            onClick={handlePrint}
            style={{
              padding: '8px 14px',
              backgroundColor: '#4f46e5',
              color: '#ffffff',
              borderRadius: '7px',
              fontWeight: 700,
              fontSize: '12px',
            }}
          >
            🖨️ បោះពុម្ព (Fit Page)
          </button>
        </div>
      </div>

      {/* Fit Page Setup Bar */}
      <div
        className="no-print"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px',
          backgroundColor: '#f8fafc',
          padding: '10px 16px',
          borderRadius: '10px',
          border: '1px solid #cbd5e1',
          fontSize: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <strong style={{ color: '#1e293b' }}>📐 Fit Page Setup:</strong>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span>ទំព័រតារាង (Page 2):</span>
            <select
              value={page2Orientation}
              onChange={(e) => setPage2Orientation(e.target.value as 'landscape' | 'portrait')}
              style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
            >
              <option value="landscape">A4 Landscape (ផ្តេក ១១ ជួរឈរ)</option>
              <option value="portrait">A4 Portrait (បញ្ឈរ Fit-to-Width)</option>
            </select>
          </label>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span>ជួរដេកក្នុង ១ ទំព័រ:</span>
            <select
              value={rowsPerPage}
              onChange={(e) => setRowsPerPage(Number(e.target.value))}
              style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
            >
              <option value={10}>១០ នាក់ / ទំព័រ (Original)</option>
              <option value={12}>១២ នាក់ / ទំព័រ</option>
              <option value={15}>១៥ នាក់ / ទំព័រ</option>
              <option value={999}>បង្ហាញទាំងអស់</option>
            </select>
          </label>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span>Fit Scale:</span>
            <select
              value={fitScale}
              onChange={(e) => setFitScale(Number(e.target.value))}
              style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
            >
              <option value={1}>100% (Original Fit)</option>
              <option value={0.95}>95% Compact Fit</option>
              <option value={0.9}>90% Tight Fit</option>
            </select>
          </label>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span>Font ក្រសួង:</span>
            <select
              value={fontFamilyMode}
              onChange={(e) => setFontFamilyMode(e.target.value as 'siemreap' | 'battambang' | 'noto')}
              style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
            >
              <option value="siemreap">Khmer OS Siemreap + Muol (ស្តង់ដារក្រសួង)</option>
              <option value="battambang">Khmer OS Battambang + Muol</option>
              <option value="noto">Noto Sans Khmer + Moul</option>
            </select>
          </label>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span>ទំហំអក្សរ:</span>
            <select
              value={fontSizePt}
              onChange={(e) => setFontSizePt(Number(e.target.value))}
              style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
            >
              <option value={10}>10pt (តូច)</option>
              <option value={10.5}>10.5pt (ស្តង់ដារក្រសួង)</option>
              <option value={11}>11pt</option>
              <option value={11.5}>11.5pt</option>
              <option value={12}>12pt (ធំ)</option>
            </select>
          </label>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={padEmptyToTen}
              onChange={(e) => setPadEmptyToTen(e.target.checked)}
            />
            <span>បង្គ្រប់ ១០ ជួរដេក (Original 1-10)</span>
          </label>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span>ស្ថានភាព៖</span>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            style={{
              padding: '4px 8px',
              borderRadius: '6px',
              border: '1px solid #cbd5e1',
              fontSize: '12px',
              fontWeight: 700,
              backgroundColor: statusConf.bg,
              color: statusConf.color,
            }}
          >
            {Object.entries(SUSPENSION_STATUS_MAP).map(([k, v]) => (
              <option key={k} value={k}>
                {v.labelKh}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleSaveChanges}
            disabled={isSaving}
            style={{
              padding: '5px 12px',
              backgroundColor: '#16a34a',
              color: '#ffffff',
              borderRadius: '6px',
              fontWeight: 700,
              fontSize: '12px',
            }}
          >
            {isSaving ? 'កំពុងរក្សាទុក...' : '💾 រក្សាទុក'}
          </button>
        </div>
      </div>

      {/* Save Notice */}
      {saveNotice && (
        <div
          className="no-print"
          style={{
            backgroundColor: '#dcfce7',
            color: '#166534',
            padding: '10px 16px',
            borderRadius: '8px',
            border: '1px solid #86efac',
            fontWeight: 700,
            fontSize: '13px',
          }}
        >
          {saveNotice}
        </div>
      )}

      {/* Sticky Live Edit Bar */}
      {isEditMode && (
        <div
          className="no-print"
          style={{
            position: 'sticky',
            top: '10px',
            zIndex: 100,
            backgroundColor: '#0f172a',
            color: '#ffffff',
            padding: '10px 18px',
            borderRadius: '10px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
            boxShadow: '0 10px 25px rgba(0,0,0,0.25)',
          }}
        >
          <div style={{ fontSize: '12.5px' }}>
            <strong>✏️ Live Edit Mode៖</strong> កែប្រែអត្ថបទគ្រប់កន្លែងផ្ទាល់លើទម្រង់ • វាយឈ្មោះក្នុងជួរតារាងដើម្បី Auto-fill គ្រប់ជួរឈរ!
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '12px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={useCustomParagraphs}
                onChange={(e) => {
                  const next = e.target.checked;
                  setUseCustomParagraphs(next);
                  if (next) {
                    if (!customSubject) setCustomSubject(defaultSubject);
                    if (!customIntro) setCustomIntro(defaultIntro);
                    if (!customBodyReason) setCustomBodyReason(defaultReason);
                    if (!customBodyRequest) setCustomBodyRequest(defaultRequest);
                    if (!customClosing) setCustomClosing(defaultClosing);
                  }
                }}
              />
              <span>កែអត្ថបទកថាខណ្ឌទាំងស្រុង (Free Text)</span>
            </label>
            <button
              type="button"
              onClick={() => setIsEditMode(false)}
              style={{
                padding: '6px 12px',
                backgroundColor: 'transparent',
                color: '#cbd5e1',
                border: '1px solid #475569',
                borderRadius: '6px',
                fontSize: '12px',
              }}
            >
              បិទ Edit Mode
            </button>
            <button
              type="button"
              onClick={handleSaveChanges}
              disabled={isSaving}
              style={{
                padding: '6px 16px',
                backgroundColor: '#16a34a',
                color: '#ffffff',
                borderRadius: '6px',
                fontWeight: 700,
                fontSize: '12.5px',
              }}
            >
              {isSaving ? 'កំពុងរក្សាទុក...' : '💾 រក្សាទុក (Save)'}
            </button>
          </div>
        </div>
      )}

      {/* Auto-Tick & Auto-Fill Drawer */}
      {showAutoTickDrawer && (
        <div className="no-print" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <SuspensionEmployeePicker
            employees={employees}
            selectedRows={rows}
            onChangeRows={setRows}
            defaultDuration={effectiveDuration}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button
              type="button"
              onClick={handleSyncDurations}
              style={{
                padding: '6px 12px',
                backgroundColor: '#eff6ff',
                color: '#1d4ed8',
                border: '1px solid #bfdbfe',
                borderRadius: '7px',
                fontSize: '12px',
                fontWeight: 700,
              }}
            >
              🔄 Sync រយៈពេលព្យួរ ({effectiveDuration}) ទៅគ្រប់ជួរដេក
            </button>
            <button
              type="button"
              onClick={handleSaveChanges}
              disabled={isSaving}
              style={{
                padding: '6px 14px',
                backgroundColor: '#16a34a',
                color: '#ffffff',
                borderRadius: '7px',
                fontSize: '12px',
                fontWeight: 700,
              }}
            >
              💾 រក្សាទុកបញ្ជីឈ្មោះ
            </button>
          </div>
        </div>
      )}

      {/* Dossier Pack Tabs (សំណុំឯកសារភ្ជាប់អនុលោមតាមក្រសួង) */}
      <div
        className="no-print"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          flexWrap: 'wrap',
          backgroundColor: '#ffffff',
          padding: '10px 14px',
          borderRadius: '10px',
          border: '1px solid #cbd5e1',
          boxShadow: '0 1px 4px rgba(0,0,0,0.03)',
        }}
      >
        <span style={{ fontSize: '12px', fontWeight: 800, color: '#0f172a', marginRight: '4px' }}>
          📁 សំណុំឯកសារក្រសួង៖
        </span>
        {[
          { id: 'ALL', label: '📚 ទាំងអស់ (Full Pack)' },
          { id: 'LETTER', label: '១. លិខិតស្នើសុំក្រសួង' },
          { id: 'LIST', label: `២. បញ្ជីឈ្មោះកម្មករ (${rows.length})` },
          { id: 'MINUTES', label: '៣. កំណត់ហេតុប្រជុំព្រមព្រៀង' },
          { id: 'NOTICE', label: '៤. សេចក្តីជូនដំណឹងកម្មករ' },
          { id: 'EVIDENCE', label: `៥. ភស្តុតាងមូលហេតុ (${evidenceFiles.length})` },
        ].map((tab) => {
          const isActive = activeDocTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveDocTab(tab.id as any)}
              style={{
                padding: '6px 12px',
                borderRadius: '7px',
                fontSize: '12px',
                fontWeight: 700,
                border: isActive ? 'none' : '1px solid #cbd5e1',
                backgroundColor: isActive ? '#1e40af' : '#f8fafc',
                color: isActive ? '#ffffff' : '#334155',
                cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Printable A4 Sheets Canvas */}
      <div
        className="suspension-canvas-bg"
        style={{
          backgroundColor: '#64748b',
          padding: '24px 12px',
          borderRadius: '12px',
          overflowX: 'auto',
        }}
      >
        <div
          id="suspension-official-doc"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '24px',
          }}
        >
          {/* ==============================================================
              PAGE 1: OFFICIAL LETTER TO MLVT (A4 PORTRAIT - FIT 1 PAGE)
              ============================================================== */}
          {(activeDocTab === 'ALL' || activeDocTab === 'LETTER') && (
          <div
            className="suspension-print-sheet suspension-sheet-portrait"
            data-orientation="portrait"
            style={{
              backgroundColor: '#ffffff',
              width: '210mm',
              minHeight: '296mm',
              padding: isBi ? '11mm 16mm' : '15mm 18mm',
              boxSizing: 'border-box',
              boxShadow: '0 10px 28px rgba(0,0,0,0.25)',
              color: '#0f172a',
              fontFamily: bodyFontCss,
              fontSize: `${letterPx}px`,
              lineHeight: isBi ? 1.52 : 1.78,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'flex-start',
            }}
          >
            <div>
              {/* National Motto */}
              <div style={{ textAlign: 'center' }}>
                <div
                  style={{
                    fontFamily: moulFontCss,
                    fontSize: `${Number(((fontSizePt + 1) * 1.3333 * fitScale).toFixed(2))}px`,
                    fontWeight: 400,
                    color: '#0f172a',
                    letterSpacing: '0.2px',
                    lineHeight: 1.45,
                  }}
                >
                  ព្រះរាជាណាចក្រកម្ពុជា
                </div>
                <div
                  style={{
                    fontFamily: moulFontCss,
                    fontSize: `${bodyPx}px`,
                    fontWeight: 400,
                    color: '#0f172a',
                    marginTop: '2px',
                    lineHeight: 1.45,
                  }}
                >
                  ជាតិ សាសនា ព្រះមហាក្សត្រ
                </div>
                {isBi && (
                  <div style={{ ...enStyle, fontWeight: 700, letterSpacing: '0.4px' }}>
                    KINGDOM OF CAMBODIA • NATION RELIGION KING
                  </div>
                )}
                <KhmerOrnamentDivider />
              </div>

              {/* Company Header Table */}
              <table className="mlvt-borderless-table" style={{ marginBottom: '10px' }}>
                <tbody>
                  <tr>
                    <td style={{ width: '65%', verticalAlign: 'top' }}>
                      <div style={{ fontWeight: 700, fontSize: `${Number((bodyPx * 1.04).toFixed(2))}px`, color: '#0f172a' }}>
                        {isEditMode ? (
                          <input
                            type="text"
                            value={companyName}
                            onChange={(e) => setCompanyName(e.target.value)}
                            style={{ width: '100%', padding: '2px 6px', border: '1px solid #3b82f6', borderRadius: '4px', fontWeight: 700 }}
                          />
                        ) : (
                          companyName || '[ឈ្មោះក្រុមហ៊ុន / សហគ្រាស]'
                        )}
                      </div>
                      <div style={{ marginTop: '2px' }}>
                        លេខ{isBi ? ' / No.' : ''}៖{' '}
                        {isEditMode ? (
                          <input
                            type="text"
                            value={letterNo}
                            onChange={(e) => setLetterNo(e.target.value)}
                            style={{ width: '210px', padding: '1px 6px', border: '1px solid #3b82f6', borderRadius: '4px' }}
                          />
                        ) : (
                          <span>{letterNo || '........................................'}</span>
                        )}
                      </div>
                      <div style={{ marginTop: '2px' }}>
                        អាសយដ្ឋាន{isBi ? ' / Address' : ''}៖{' '}
                        {isEditMode ? (
                          <input
                            type="text"
                            value={companyAddress}
                            onChange={(e) => setCompanyAddress(e.target.value)}
                            placeholder="ភូមិ/សង្កាត់/ខណ្ឌ/រាជធានី-ខេត្ត..."
                            style={{ width: '80%', padding: '1px 6px', border: '1px solid #3b82f6', borderRadius: '4px' }}
                          />
                        ) : (
                          <span>{companyAddress || '.....................................................'}</span>
                        )}
                      </div>
                    </td>
                    <td style={{ width: '35%', textAlign: 'right', verticalAlign: 'top' }}>
                      {settings?.logoUrl && (
                        <img
                          src={settings.logoUrl}
                          alt="Logo"
                          style={{ height: '44px', objectFit: 'contain', display: 'inline-block' }}
                        />
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Recipient */}
              <div style={{ textAlign: 'center', margin: '10px 0 14px 0' }}>
                <div
                  style={{
                    fontFamily: moulFontCss,
                    fontSize: `${bodyPx}px`,
                    fontWeight: 400,
                    marginBottom: '4px',
                    lineHeight: 1.5,
                  }}
                >
                  សូមគោរពជូន
                </div>
                {isEditMode ? (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                    <select
                      value={recipientType}
                      onChange={(e) => setRecipientType(e.target.value)}
                      style={{ padding: '3px 8px', border: '1px solid #3b82f6', borderRadius: '5px', fontWeight: 700, fontSize: '11.5px' }}
                    >
                      <option value="MINISTER">ឯកឧត្តមរដ្ឋមន្ត្រីក្រសួងការងារ និងបណ្តុះបណ្តាលវិជ្ជាជីវៈ</option>
                      <option value="PROVINCIAL_DEPT">លោកប្រធានមន្ទីរការងារ និងបណ្តុះបណ្តាលវិជ្ជាជីវៈ រាជធានី/ខេត្ត</option>
                    </select>
                    {recipientType === 'PROVINCIAL_DEPT' && (
                      <input
                        type="text"
                        value={provinceName}
                        onChange={(e) => setProvinceName(e.target.value)}
                        placeholder="ឈ្មោះរាជធានី/ខេត្ត..."
                        style={{ width: '240px', padding: '2px 6px', border: '1px solid #3b82f6', borderRadius: '4px', textAlign: 'center' }}
                      />
                    )}
                  </div>
                ) : (
                  <>
                    <div
                      style={{
                        fontFamily: moulFontCss,
                        fontWeight: 400,
                        fontSize: `${letterPx}px`,
                        lineHeight: 1.45,
                      }}
                    >
                      {recipientFullDisplay}
                    </div>
                    {isBi && (
                      <div style={{ ...enStyle, fontWeight: 700 }}>
                        {recipientType === 'PROVINCIAL_DEPT'
                          ? `Respectfully Submitted To: Director of Department of Labour and Vocational Training, ${provinceName || 'Province'}`
                          : 'Respectfully Submitted To: H.E. Minister of Labour and Vocational Training'}
                      </div>
                    )}
                    {recipientSubHint && !isBi && (
                      <div style={{ fontSize: `${Number((bodyPx * 0.85).toFixed(2))}px`, color: '#334155', marginTop: '2px' }}>
                        {recipientSubHint}
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Subject & Reference Table */}
              <table className="mlvt-borderless-table" style={{ marginBottom: '10px' }}>
                <tbody>
                  <tr>
                    <td style={{ width: isBi ? '16%' : '13%', fontWeight: 800, verticalAlign: 'top', paddingBottom: '5px' }}>
                      កម្មវត្ថុ៖
                      {isBi && <div style={{ ...enStyle, fontWeight: 700 }}>Subject:</div>}
                    </td>
                    <td style={{ width: isBi ? '84%' : '87%', fontWeight: 700, verticalAlign: 'top', paddingBottom: '5px' }}>
                      {isEditMode && useCustomParagraphs ? (
                        <textarea
                          rows={2}
                          value={customSubject}
                          onChange={(e) => setCustomSubject(e.target.value)}
                          style={{ width: '100%', padding: '3px 6px', border: '1px solid #3b82f6', borderRadius: '4px', fontFamily: 'inherit', fontWeight: 700 }}
                        />
                      ) : (
                        <>
                          <div>{defaultSubject}</div>
                          {isBi && (
                            <div style={{ ...enStyle, fontWeight: 700 }}>
                              Request for Temporary Suspension of Employment Contracts for {counts.totalWorkers} Employee(s) ({counts.femaleWorkers} Female).
                            </div>
                          )}
                        </>
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ fontWeight: 800, verticalAlign: 'top' }}>
                      យោង៖
                      {isBi && <div style={{ ...enStyle, fontWeight: 700 }}>Ref:</div>}
                    </td>
                    <td style={{ verticalAlign: 'top' }}>
                      <div>
                        - ច្បាប់ស្តីពីការងារ ត្រង់មាត្រា ៧១ និងបទប្បញ្ញត្តិពាក់ព័ន្ធជាធរមាន
                        {isBi && (
                          <div style={enStyle}>- Article 71 of the Cambodian Labour Law and applicable regulations</div>
                        )}
                      </div>
                      <div style={{ marginTop: '2px' }}>
                        - លិខិតចុះបញ្ជីការសហគ្រាស លេខ{' '}
                        {isEditMode ? (
                          <input
                            type="text"
                            value={enterpriseRegNo}
                            onChange={(e) => setEnterpriseRegNo(e.target.value)}
                            placeholder="លេខចុះបញ្ជី..."
                            style={{ width: '150px', padding: '1px 5px', border: '1px solid #3b82f6', borderRadius: '4px' }}
                          />
                        ) : (
                          <span>{enterpriseRegNo || '.............................'}</span>
                        )}{' '}
                        ចុះថ្ងៃទី{' '}
                        {isEditMode ? (
                          <input
                            type="text"
                            value={enterpriseRegDate}
                            onChange={(e) => setEnterpriseRegDate(e.target.value)}
                            placeholder=".. ខែ .. ឆ្នាំ ២០.."
                            style={{ width: '165px', padding: '1px 5px', border: '1px solid #3b82f6', borderRadius: '4px' }}
                          />
                        ) : (
                          <span>{enterpriseRegDate || '....... ខែ ............ ឆ្នាំ ២០......'}</span>
                        )}
                        {isBi && (
                          <div style={enStyle}>
                            - Enterprise Registration No. {enterpriseRegNo || '........'} dated {enterpriseRegDate || '........'}
                          </div>
                        )}
                      </div>
                      <div style={{ marginTop: '2px' }}>
                        - កំណត់ហេតុប្រជុំពិភាក្សាជាមួយតំណាងកម្មករនិយោជិត/សហជីព ចុះថ្ងៃទី{' '}
                        {isEditMode ? (
                          <input
                            type="text"
                            value={meetingMinutesDate}
                            onChange={(e) => setMeetingMinutesDate(e.target.value)}
                            placeholder=".. ខែ .. ឆ្នាំ ២០.."
                            style={{ width: '180px', padding: '1px 5px', border: '1px solid #3b82f6', borderRadius: '4px' }}
                          />
                        ) : (
                          <span>{meetingMinutesDate || '....... ខែ ............ ឆ្នាំ ២០......'}</span>
                        )}
                        {isBi && (
                          <div style={enStyle}>
                            - Minutes of Consultation Meeting with Workers / Union Representatives dated {meetingMinutesDate || '........'}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Quick Representative & Reason Editor Strip inside Edit Mode */}
              {isEditMode && !useCustomParagraphs && (
                <div
                  className="no-print"
                  style={{
                    backgroundColor: '#eff6ff',
                    border: '1px dashed #3b82f6',
                    borderRadius: '8px',
                    padding: '10px',
                    marginBottom: '10px',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '8px',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#1e40af', marginBottom: '2px' }}>
                      ⚡ Auto-fill អ្នកតំណាងតាមឈ្មោះ៖
                    </div>
                    <PersonAutoFillSelect
                      employees={employees}
                      valueName={representativeName}
                      onSelectPerson={(emp) => {
                        const nm = getEmployeeDisplayNameKh(emp);
                        setRepresentativeName(nm);
                        setRepresentativeRole(emp.position || 'តំណាងនិយោជក');
                      }}
                    />
                  </div>
                  <div>
                    <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#1e40af', marginBottom: '2px' }}>
                      ឈ្មោះ & តួនាទីអ្នកតំណាង៖
                    </div>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <input
                        type="text"
                        value={representativeName}
                        onChange={(e) => setRepresentativeName(e.target.value)}
                        placeholder="ឈ្មោះ..."
                        style={{ width: '50%', padding: '5px', border: '1px solid #93c5fd', borderRadius: '5px', fontSize: '11.5px' }}
                      />
                      <input
                        type="text"
                        value={representativeRole}
                        onChange={(e) => setRepresentativeRole(e.target.value)}
                        placeholder="តួនាទី..."
                        style={{ width: '50%', padding: '5px', border: '1px solid #93c5fd', borderRadius: '5px', fontSize: '11.5px' }}
                      />
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#1e40af', marginBottom: '2px' }}>
                      ថ្ងៃចាប់ផ្តើម - បញ្ចប់ & រយៈពេល៖
                    </div>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        style={{ width: '34%', padding: '4px', border: '1px solid #93c5fd', borderRadius: '5px', fontSize: '11px' }}
                      />
                      <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        style={{ width: '34%', padding: '4px', border: '1px solid #93c5fd', borderRadius: '5px', fontSize: '11px' }}
                      />
                      <input
                        type="text"
                        value={durationLabel}
                        onChange={(e) => setDurationLabel(e.target.value)}
                        placeholder={durationCalc.labelKh}
                        style={{ width: '32%', padding: '4px', border: '1px solid #93c5fd', borderRadius: '5px', fontSize: '11px' }}
                      />
                    </div>
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3px', flexWrap: 'wrap', gap: '4px' }}>
                      <span style={{ fontSize: '10.5px', fontWeight: 700, color: '#1e40af' }}>
                        មូលហេតុព្យួរការងារ (ជ្រើសគំរូ ឬវាយបញ្ចូល)៖
                      </span>
                      <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                        {MLVT_REASON_PRESETS.map((p) => (
                          <button
                            key={p.key}
                            type="button"
                            onClick={() => {
                              setReasonCategory(p.key);
                              setReasonText(p.text);
                            }}
                            style={{
                              padding: '2px 7px',
                              borderRadius: '4px',
                              border: '1px solid #93c5fd',
                              backgroundColor: reasonCategory === p.key ? '#2563eb' : '#ffffff',
                              color: reasonCategory === p.key ? '#ffffff' : '#1e40af',
                              fontSize: '10px',
                              fontWeight: 600,
                            }}
                          >
                            {p.labelKh}
                          </button>
                        ))}
                      </div>
                    </div>
                    <textarea
                      rows={2}
                      value={reasonText}
                      onChange={(e) => setReasonText(e.target.value)}
                      style={{ width: '100%', padding: '5px 8px', border: '1px solid #93c5fd', borderRadius: '5px', fontSize: '11.5px', fontFamily: 'inherit' }}
                    />
                  </div>
                </div>
              )}

              {/* Body Paragraphs */}
              <div style={{ textAlign: 'justify', display: 'flex', flexDirection: 'column', gap: '9px' }}>
                {isEditMode && useCustomParagraphs ? (
                  <>
                    <textarea
                      rows={3}
                      value={customIntro}
                      onChange={(e) => setCustomIntro(e.target.value)}
                      style={{ width: '100%', padding: '5px 8px', border: '1px solid #3b82f6', borderRadius: '5px', fontFamily: 'inherit', fontSize: '11.5px' }}
                    />
                    <textarea
                      rows={3}
                      value={customBodyReason}
                      onChange={(e) => setCustomBodyReason(e.target.value)}
                      style={{ width: '100%', padding: '5px 8px', border: '1px solid #3b82f6', borderRadius: '5px', fontFamily: 'inherit', fontSize: '11.5px' }}
                    />
                    <textarea
                      rows={4}
                      value={customBodyRequest}
                      onChange={(e) => setCustomBodyRequest(e.target.value)}
                      style={{ width: '100%', padding: '5px 8px', border: '1px solid #3b82f6', borderRadius: '5px', fontFamily: 'inherit', fontSize: '11.5px' }}
                    />
                    <input
                      type="text"
                      value={customClosing}
                      onChange={(e) => setCustomClosing(e.target.value)}
                      style={{ width: '100%', padding: '5px 8px', border: '1px solid #3b82f6', borderRadius: '5px', fontFamily: 'inherit', fontSize: '11.5px' }}
                    />
                  </>
                ) : (
                  <>
                    <p style={{ textIndent: '36px', margin: 0 }}>
                      {defaultIntro}
                      {isBi && (
                        <span style={{ ...enStyle, display: 'block', textIndent: '36px' }}>
                          With reference to the subject and documents above, I, {representativeName || '........'}, {representativeRole || 'Representative'} on behalf of {companyName} located at {companyAddress || '........'}, respectfully inform {recipientType === 'PROVINCIAL_DEPT' ? 'the Director' : 'Your Excellency'} that:
                        </span>
                      )}
                    </p>
                    <p style={{ textIndent: '36px', margin: 0 }}>
                      {defaultReason}
                      {isBi && (
                        <span style={{ ...enStyle, display: 'block', textIndent: '36px' }}>
                          {buildSuspensionReasonParagraphEn(companyName, reasonCategory, reasonText)}
                        </span>
                      )}
                    </p>
                    <p style={{ textIndent: '36px', margin: 0 }}>
                      {defaultRequest}
                      {isBi && (
                        <span style={{ ...enStyle, display: 'block', textIndent: '36px' }}>
                          Therefore, I kindly request {recipientType === 'PROVINCIAL_DEPT' ? 'the Director' : 'Your Excellency'} to review and approve the temporary suspension of employment contracts for {counts.totalWorkers} employee(s) ({counts.femaleWorkers} female) for {formatDurationEn(startDate, endDate)} (not exceeding 2 months), from {formatDateDDMMYYYY(startDate)} to {formatDateDDMMYYYY(endDate)}, while maintaining employees&apos; seniority in compliance with the Labour Law (as per the attached employee list).
                        </span>
                      )}
                    </p>
                    <p style={{ textIndent: '36px', margin: 0 }}>
                      {defaultClosing}
                      {isBi && (
                        <span style={{ ...enStyle, display: 'block', textIndent: '36px' }}>
                          Please accept, {recipientType === 'PROVINCIAL_DEPT' ? 'Mr./Ms. Director' : 'Your Excellency'}, my highest consideration and kind approval.
                        </span>
                      )}
                    </p>
                  </>
                )}
              </div>
            </div>

            {/* Page 1 Footer: Attachments & Employer Signature */}
            <div style={{ marginTop: isBi ? '14px' : '28px' }}>
              <table className="mlvt-borderless-table">
                <tbody>
                  <tr>
                    <td style={{ width: '52%', verticalAlign: 'top' }}>
                      <div style={{ fontWeight: 700, textDecoration: 'underline', marginBottom: '4px' }}>
                        ឯកសារភ្ជាប់{isBi ? ' / Attachments' : ''}៖
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', fontSize: `${Number((bodyPx * 0.9).toFixed(2))}px` }}>
                        {attachments.map((att, idx) => (
                          <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <span>-</span>
                            {isEditMode ? (
                              <>
                                <input
                                  type="text"
                                  value={att}
                                  onChange={(e) => {
                                    const next = [...attachments];
                                    next[idx] = e.target.value;
                                    setAttachments(next);
                                  }}
                                  style={{ flex: 1, padding: '1px 5px', border: '1px solid #3b82f6', borderRadius: '4px', fontSize: '11px' }}
                                />
                                {attachments.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => setAttachments(attachments.filter((_, i) => i !== idx))}
                                    style={{ color: '#ef4444', background: 'transparent', fontSize: '12px' }}
                                  >
                                    ✕
                                  </button>
                                )}
                              </>
                            ) : (
                              <span>
                                {att}
                                {isBi && (
                                  <span style={{ ...enStyle, display: 'inline', marginLeft: '4px' }}>
                                    ({translateAttachmentEn(att)})
                                  </span>
                                )}
                              </span>
                            )}
                          </div>
                        ))}
                        {isEditMode && (
                          <button
                            type="button"
                            onClick={() => setAttachments([...attachments, 'ឯកសារបន្ថែម...'])}
                            style={{
                              alignSelf: 'flex-start',
                              marginTop: '3px',
                              padding: '2px 8px',
                              backgroundColor: '#eff6ff',
                              color: '#2563eb',
                              border: '1px solid #bfdbfe',
                              borderRadius: '4px',
                              fontSize: '10.5px',
                              fontWeight: 700,
                            }}
                          >
                            + បន្ថែមឯកសារភ្ជាប់
                          </button>
                        )}
                      </div>
                    </td>

                    <td style={{ width: '48%', verticalAlign: 'top', textAlign: 'center' }}>
                      <div>
                        ធ្វើនៅ{' '}
                        {isEditMode ? (
                          <input
                            type="text"
                            value={signLocation}
                            onChange={(e) => setSignLocation(e.target.value)}
                            style={{ width: '110px', padding: '1px 4px', border: '1px solid #3b82f6', borderRadius: '4px', textAlign: 'center' }}
                          />
                        ) : (
                          <span>{signLocation || '........................'}</span>
                        )}{' '}
                        ថ្ងៃទី {signParts.dayKh} ខែ {signParts.monthKh} ឆ្នាំ {signParts.yearKh}
                      </div>
                      {isBi && (
                        <div style={enStyle}>
                          Done at {signLocation || '...'}, Date: {formatDateDDMMYYYY(signDate)}
                        </div>
                      )}
                      {isEditMode && (
                        <div style={{ marginTop: '3px' }}>
                          <input
                            type="date"
                            value={signDate}
                            onChange={(e) => setSignDate(e.target.value)}
                            style={{ padding: '1px 6px', border: '1px solid #3b82f6', borderRadius: '4px', fontSize: '11px' }}
                          />
                        </div>
                      )}
                      <div style={{ fontWeight: 800, marginTop: '4px' }}>
                        {isEditMode ? (
                          <input
                            type="text"
                            value={signatoryTitle}
                            onChange={(e) => setSignatoryTitle(e.target.value)}
                            style={{ width: '90%', padding: '1px 5px', border: '1px solid #3b82f6', borderRadius: '4px', textAlign: 'center', fontWeight: 700 }}
                          />
                        ) : (
                          signatoryTitle
                        )}
                      </div>
                      <div style={{ fontSize: `${Number((bodyPx * 0.88).toFixed(2))}px`, fontStyle: 'italic', color: '#475569' }}>
                        (ហត្ថលេខា ឈ្មោះ និងត្រាក្រុមហ៊ុន){isBi ? ' / (Signature, Name & Stamp)' : ''}
                      </div>
                      <div style={{ height: isBi ? '38px' : '52px' }} />
                      <div style={{ fontWeight: 700 }}>
                        {isEditMode ? (
                          <input
                            type="text"
                            value={signatoryName}
                            onChange={(e) => setSignatoryName(e.target.value)}
                            placeholder="ឈ្មោះនាយក/តំណាង..."
                            style={{ width: '80%', padding: '2px 6px', border: '1px solid #3b82f6', borderRadius: '4px', textAlign: 'center' }}
                          />
                        ) : (
                          signatoryName
                        )}
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          )}

          {/* ==============================================================
              PAGE 2+: EMPLOYEE SUSPENSION LIST (11 COLUMNS, FIT-PAGE SETUP)
              ============================================================== */}
          {(activeDocTab === 'ALL' || activeDocTab === 'LIST') && paginatedPages.map((page, pageIdx) => {
            const isLastPage = pageIdx === paginatedPages.length - 1;
            const isLandscape = page2Orientation === 'landscape';

            return (
              <div
                key={`page-2-${pageIdx}`}
                className={`suspension-print-sheet ${
                  isLandscape ? 'suspension-sheet-landscape' : 'suspension-sheet-portrait'
                }`}
                data-orientation={page2Orientation}
                style={{
                  backgroundColor: '#ffffff',
                  width: isLandscape ? '297mm' : '210mm',
                  minHeight: isLandscape ? '209mm' : '296mm',
                  padding: isLandscape ? '9mm 11mm' : '11mm 10mm',
                  boxSizing: 'border-box',
                  boxShadow: '0 10px 28px rgba(0,0,0,0.25)',
                  color: '#0f172a',
                  fontFamily: bodyFontCss,
                  fontSize: `${tablePx}px`,
                  lineHeight: 1.42,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  {/* Page 2 Header */}
                  <div style={{ textAlign: 'center', marginBottom: '6px' }}>
                    <div
                      style={{
                        fontFamily: moulFontCss,
                        fontSize: `${bodyPx}px`,
                        fontWeight: 400,
                      }}
                    >
                      ព្រះរាជាណាចក្រកម្ពុជា
                    </div>
                    <div
                      style={{
                        fontFamily: moulFontCss,
                        fontSize: `${Number((bodyPx * 0.92).toFixed(2))}px`,
                        fontWeight: 400,
                      }}
                    >
                      ជាតិ សាសនា ព្រះមហាក្សត្រ
                    </div>
                    <div
                      style={{
                        fontFamily: moulFontCss,
                        fontSize: `${bodyPx}px`,
                        fontWeight: 400,
                        marginTop: '4px',
                      }}
                    >
                      បញ្ជីឈ្មោះកម្មករនិយោជិតស្នើសុំព្យួរកិច្ចសន្យាការងារ
                      {paginatedPages.length > 1 && (
                        <span style={{ fontFamily: 'inherit', fontSize: '10px', fontWeight: 600, marginLeft: '8px', color: '#475569' }}>
                          (ទំព័រ {toKhmerDigits(pageIdx + 1)}/{toKhmerDigits(paginatedPages.length)})
                        </span>
                      )}
                      {isBi && (
                        <div style={{ ...enStyle, fontWeight: 700, textTransform: 'uppercase' }}>
                          LIST OF EMPLOYEES PROPOSED FOR WORK CONTRACT SUSPENSION
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Company & Period Strip */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '8px',
                      marginBottom: '6px',
                      fontWeight: 700,
                      fontSize: `${Number((bodyPx * 0.9).toFixed(2))}px`,
                    }}
                  >
                    <div>
                      ឈ្មោះក្រុមហ៊ុន/សហគ្រាស{isBi ? ' (Enterprise)' : ''}៖ {companyName || '............................................................'}
                    </div>
                    <div>
                      រយៈពេលព្យួរ{isBi ? ' (Period)' : ''}៖ ចាប់ពីថ្ងៃទី {startParts.shortDateKh} ដល់ថ្ងៃទី {endParts.shortDateKh}
                      {isBi ? ` (${formatDateDDMMYYYY(startDate)} - ${formatDateDDMMYYYY(endDate)})` : ''}
                    </div>
                  </div>

                  {/* In-edit toolbar for adding row */}
                  {isEditMode && pageIdx === 0 && (
                    <div
                      className="no-print"
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '6px',
                        padding: '6px 10px',
                        backgroundColor: '#f0fdf4',
                        border: '1px solid #86efac',
                        borderRadius: '6px',
                        fontSize: '11.5px',
                      }}
                    >
                      <span style={{ color: '#166534', fontWeight: 700 }}>
                        💡 វាយឈ្មោះក្នុងជួរ &quot;គោត្តនាម និងនាម&quot; ដើម្បី Auto-fill គ្រប់ជួរឈរ ឬកែប្រែទិន្នន័យផ្ទាល់តាមចិត្ត!
                      </span>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="button"
                          onClick={handleSyncDurations}
                          style={{
                            padding: '3px 9px',
                            backgroundColor: '#eff6ff',
                            color: '#1d4ed8',
                            border: '1px solid #93c5fd',
                            borderRadius: '5px',
                            fontWeight: 700,
                            fontSize: '11px',
                          }}
                        >
                          🔄 Sync រយៈពេលព្យួរ
                        </button>
                        <button
                          type="button"
                          onClick={handleAddEmptyRow}
                          style={{
                            padding: '3px 9px',
                            backgroundColor: '#16a34a',
                            color: '#ffffff',
                            borderRadius: '5px',
                            fontWeight: 700,
                            fontSize: '11px',
                          }}
                        >
                          + បន្ថែមជួរដេក
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 11-Column Official MLVT Table */}
                  <table className="mlvt-grid-table">
                    <thead>
                      <tr>
                        <th style={{ width: '3.5%' }}>ល.រ{isBi && <div style={{ fontSize: '8.5px', fontWeight: 600 }}>No.</div>}</th>
                        <th style={{ width: '14.5%' }}>គោត្តនាម និងនាម{isBi && <div style={{ fontSize: '8.5px', fontWeight: 600 }}>Full Name</div>}</th>
                        <th style={{ width: '5%' }}>ភេទ{isBi && <div style={{ fontSize: '8.5px', fontWeight: 600 }}>Sex</div>}</th>
                        <th style={{ width: '8.5%' }}>ថ្ងៃខែឆ្នាំកំណើត{isBi && <div style={{ fontSize: '8.5px', fontWeight: 600 }}>DOB</div>}</th>
                        <th style={{ width: '12.5%' }}>លេខអត្តសញ្ញាណប័ណ្ណ ឬលិខិតឆ្លងដែន{isBi && <div style={{ fontSize: '8.5px', fontWeight: 600 }}>ID Card / Passport</div>}</th>
                        <th style={{ width: '10.5%' }}>លេខបណ្ណ ប.ស.ស.{isBi && <div style={{ fontSize: '8.5px', fontWeight: 600 }}>NSSF No.</div>}</th>
                        <th style={{ width: '9%' }}>លេខអត្តសញ្ញាណការងារ{isBi && <div style={{ fontSize: '8.5px', fontWeight: 600 }}>Work ID</div>}</th>
                        <th style={{ width: '13.5%' }}>តួនាទី / ផ្នែក{isBi && <div style={{ fontSize: '8.5px', fontWeight: 600 }}>Position / Dept</div>}</th>
                        <th style={{ width: '8.5%' }}>ថ្ងៃខែឆ្នាំចូលធ្វើការ{isBi && <div style={{ fontSize: '8.5px', fontWeight: 600 }}>Start Date</div>}</th>
                        <th style={{ width: '8%' }}>រយៈពេលព្យួរ (ចំនួនថ្ងៃ/ខែ){isBi && <div style={{ fontSize: '8.5px', fontWeight: 600 }}>Duration</div>}</th>
                        <th style={{ width: '6.5%' }}>ស្នាមមេដៃ ឬហត្ថលេខា{isBi && <div style={{ fontSize: '8.5px', fontWeight: 600 }}>Thumbprint / Sign</div>}</th>
                        {isEditMode && <th className="no-print" style={{ width: '3%' }}>លុប</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {page.items.map(({ row, globalIndex }) => {
                        const rowMatches =
                          isEditMode && activeRowSearchIdx === globalIndex
                            ? (row.fullName.trim()
                                ? employees.filter((e) => matchEmployeeToken(e, row.fullName))
                                : employees
                              ).slice(0, 10)
                            : [];

                        return (
                          <tr key={row.rowId} style={{ height: isEditMode ? '30px' : '27px' }}>
                            <td style={{ textAlign: 'center', fontWeight: 700 }}>
                              {toKhmerDigits(globalIndex + 1)}
                            </td>

                            {/* Full Name with Auto-Fill Combobox in Edit Mode */}
                            <td style={{ position: 'relative', textAlign: 'left', fontWeight: 600 }}>
                              {isEditMode ? (
                                <>
                                  <input
                                    type="text"
                                    value={row.fullName}
                                    onFocus={() => setActiveRowSearchIdx(globalIndex)}
                                    onChange={(e) => {
                                      handleUpdateRowField(globalIndex, 'fullName', e.target.value);
                                      setActiveRowSearchIdx(globalIndex);
                                    }}
                                    placeholder="វាយឈ្មោះ..."
                                    style={{
                                      width: '100%',
                                      padding: '2px 4px',
                                      border: '1px solid #93c5fd',
                                      borderRadius: '3px',
                                      fontSize: '10.5px',
                                    }}
                                  />
                                  {activeRowSearchIdx === globalIndex && rowMatches.length > 0 && (
                                    <div
                                      className="no-print"
                                      style={{
                                        position: 'absolute',
                                        top: '100%',
                                        left: 0,
                                        width: '250px',
                                        backgroundColor: '#ffffff',
                                        border: '1px solid #3b82f6',
                                        borderRadius: '6px',
                                        boxShadow: '0 8px 20px rgba(0,0,0,0.18)',
                                        zIndex: 200,
                                        maxHeight: '180px',
                                        overflowY: 'auto',
                                      }}
                                    >
                                      {rowMatches.map((emp) => (
                                        <div
                                          key={emp.id}
                                          onMouseDown={(e) => {
                                            e.preventDefault();
                                            handleAutoFillRowByEmployee(globalIndex, emp);
                                          }}
                                          style={{
                                            padding: '5px 8px',
                                            borderBottom: '1px solid #f1f5f9',
                                            cursor: 'pointer',
                                            fontSize: '11px',
                                          }}
                                        >
                                          <div style={{ fontWeight: 700 }}>
                                            {getEmployeeDisplayNameKh(emp)} ({emp.employeeId})
                                          </div>
                                          <div style={{ fontSize: '10px', color: '#64748b' }}>
                                            {emp.position} / {emp.department}
                                          </div>
                                        </div>
                                      ))}
                                      <div
                                        onMouseDown={() => setActiveRowSearchIdx(null)}
                                        style={{ padding: '4px 8px', fontSize: '10px', color: '#64748b', textAlign: 'center', backgroundColor: '#f8fafc', cursor: 'pointer' }}
                                      >
                                        បិទបញ្ជីជ្រើសរើស
                                      </div>
                                    </div>
                                  )}
                                </>
                              ) : (
                                row.fullName
                              )}
                            </td>

                            <td style={{ textAlign: 'center' }}>
                              {isEditMode ? (
                                <select
                                  value={row.gender}
                                  onChange={(e) => handleUpdateRowField(globalIndex, 'gender', e.target.value)}
                                  style={{ width: '100%', padding: '2px', border: '1px solid #cbd5e1', borderRadius: '3px', fontSize: '10px' }}
                                >
                                  <option value="">-</option>
                                  <option value="ស្រី">ស្រី</option>
                                  <option value="ប្រុស">ប្រុស</option>
                                </select>
                              ) : (
                                row.gender
                              )}
                            </td>

                            <td style={{ textAlign: 'center' }}>
                              {isEditMode ? (
                                <input
                                  type="text"
                                  value={row.dob}
                                  onChange={(e) => handleUpdateRowField(globalIndex, 'dob', e.target.value)}
                                  style={{ width: '100%', padding: '2px 3px', border: '1px solid #cbd5e1', borderRadius: '3px', fontSize: '10px', textAlign: 'center' }}
                                />
                              ) : (
                                row.dob
                              )}
                            </td>

                            <td style={{ textAlign: 'center' }}>
                              {isEditMode ? (
                                <input
                                  type="text"
                                  value={row.nationalId}
                                  onChange={(e) => handleUpdateRowField(globalIndex, 'nationalId', e.target.value)}
                                  style={{ width: '100%', padding: '2px 3px', border: '1px solid #cbd5e1', borderRadius: '3px', fontSize: '10px', textAlign: 'center' }}
                                />
                              ) : (
                                row.nationalId
                              )}
                            </td>

                            <td style={{ textAlign: 'center' }}>
                              {isEditMode ? (
                                <input
                                  type="text"
                                  value={row.nssfNo}
                                  onChange={(e) => handleUpdateRowField(globalIndex, 'nssfNo', e.target.value)}
                                  style={{ width: '100%', padding: '2px 3px', border: '1px solid #cbd5e1', borderRadius: '3px', fontSize: '10px', textAlign: 'center' }}
                                />
                              ) : (
                                row.nssfNo
                              )}
                            </td>

                            <td style={{ textAlign: 'center' }}>
                              {isEditMode ? (
                                <input
                                  type="text"
                                  value={row.workBookNo || row.employeeId}
                                  onChange={(e) => handleUpdateRowField(globalIndex, 'workBookNo', e.target.value)}
                                  style={{ width: '100%', padding: '2px 3px', border: '1px solid #cbd5e1', borderRadius: '3px', fontSize: '10px', textAlign: 'center' }}
                                />
                              ) : (
                                row.workBookNo || row.employeeId
                              )}
                            </td>

                            <td style={{ textAlign: 'left' }}>
                              {isEditMode ? (
                                <input
                                  type="text"
                                  value={row.positionDept}
                                  onChange={(e) => handleUpdateRowField(globalIndex, 'positionDept', e.target.value)}
                                  style={{ width: '100%', padding: '2px 3px', border: '1px solid #cbd5e1', borderRadius: '3px', fontSize: '10px' }}
                                />
                              ) : (
                                row.positionDept
                              )}
                            </td>

                            <td style={{ textAlign: 'center' }}>
                              {isEditMode ? (
                                <input
                                  type="text"
                                  value={row.hireDate}
                                  onChange={(e) => handleUpdateRowField(globalIndex, 'hireDate', e.target.value)}
                                  style={{ width: '100%', padding: '2px 3px', border: '1px solid #cbd5e1', borderRadius: '3px', fontSize: '10px', textAlign: 'center' }}
                                />
                              ) : (
                                row.hireDate
                              )}
                            </td>

                            <td style={{ textAlign: 'center' }}>
                              {isEditMode ? (
                                <input
                                  type="text"
                                  value={row.duration}
                                  onChange={(e) => handleUpdateRowField(globalIndex, 'duration', e.target.value)}
                                  style={{ width: '100%', padding: '2px 3px', border: '1px solid #cbd5e1', borderRadius: '3px', fontSize: '10px', textAlign: 'center' }}
                                />
                              ) : (
                                row.duration
                              )}
                            </td>

                            <td style={{ textAlign: 'center' }}>
                              {isEditMode ? (
                                <input
                                  type="text"
                                  value={row.note}
                                  onChange={(e) => handleUpdateRowField(globalIndex, 'note', e.target.value)}
                                  style={{ width: '100%', padding: '2px 3px', border: '1px solid #cbd5e1', borderRadius: '3px', fontSize: '10px', textAlign: 'center' }}
                                />
                              ) : (
                                row.note
                              )}
                            </td>

                            {isEditMode && (
                              <td className="no-print" style={{ textAlign: 'center' }}>
                                {globalIndex < rows.length && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveRow(globalIndex)}
                                    style={{ color: '#ef4444', background: 'transparent', fontSize: '12px' }}
                                    title="លុបជួរនេះ"
                                  >
                                    ✕
                                  </button>
                                )}
                              </td>
                            )}
                          </tr>
                        );
                      })}

                      {/* Summary Row on Last Page */}
                      {isLastPage && (
                        <tr>
                          <td colSpan={2} style={{ textAlign: 'center', fontWeight: 800, backgroundColor: '#f8fafc' }}>
                            សរុបរួម{isBi ? ' / Total' : ''}
                          </td>
                          <td colSpan={isEditMode ? 10 : 9} style={{ textAlign: 'left', fontWeight: 800, backgroundColor: '#f8fafc', paddingLeft: '10px' }}>
                            កម្មករនិយោជិតសរុបចំនួន៖ {counts.totalWorkers > 0 ? totalKh : '..............'} នាក់ &nbsp;&nbsp;
                            (ស្រីចំនួន៖ {counts.totalWorkers > 0 ? femaleKh : '..............'} នាក់ / ប្រុសចំនួន៖ {counts.totalWorkers > 0 ? maleKh : '..............'} នាក់)
                            {isBi && (
                              <span style={{ fontFamily: "'Times New Roman', serif", fontWeight: 600, marginLeft: '10px', color: '#334155' }}>
                                [Total: {counts.totalWorkers} • Female: {counts.femaleWorkers} • Male: {counts.maleWorkers}]
                              </span>
                            )}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* 3-Column Signature Block on Last Page */}
                {isLastPage && (
                  <div style={{ marginTop: '14px' }}>
                    <table className="mlvt-borderless-table">
                      <tbody>
                        <tr>
                          <td style={{ width: '33%', textAlign: 'center', verticalAlign: 'top' }}>
                            <div style={{ fontWeight: 800 }}>បានឃើញ និងឯកភាព{isBi ? ' / Approved by' : ''}</div>
                            <div style={{ fontWeight: 700 }}>
                              {isEditMode ? (
                                <input
                                  type="text"
                                  value={unionRepTitle}
                                  onChange={(e) => setUnionRepTitle(e.target.value)}
                                  style={{ width: '90%', padding: '1px 4px', border: '1px solid #3b82f6', borderRadius: '4px', textAlign: 'center', fontSize: '10.5px' }}
                                />
                              ) : (
                                unionRepTitle
                              )}
                            </div>
                            {isBi && <div style={{ ...enStyle, fontWeight: 700 }}>Workers / Union Representative</div>}
                            <div style={{ fontSize: '10px', fontStyle: 'italic', color: '#475569' }}>
                              (ហត្ថលេខា ឬស្នាមមេដៃ និងឈ្មោះ){isBi ? ' / (Sign or Thumbprint & Name)' : ''}
                            </div>
                            <div style={{ height: '42px' }} />
                            <div style={{ fontWeight: 700 }}>
                              {isEditMode ? (
                                <input
                                  type="text"
                                  value={unionRepName}
                                  onChange={(e) => setUnionRepName(e.target.value)}
                                  placeholder="ឈ្មោះតំណាងកម្មករ..."
                                  style={{ width: '80%', padding: '1px 4px', border: '1px solid #3b82f6', borderRadius: '4px', textAlign: 'center', fontSize: '10.5px' }}
                                />
                              ) : (
                                unionRepName
                              )}
                            </div>
                          </td>

                          <td style={{ width: '33%', textAlign: 'center', verticalAlign: 'top' }}>
                            <div style={{ fontWeight: 800 }}>អ្នករៀបចំបញ្ជី{isBi ? ' / Prepared by' : ''}</div>
                            <div style={{ fontWeight: 700 }}>
                              {isEditMode ? (
                                <input
                                  type="text"
                                  value={preparerTitle}
                                  onChange={(e) => setPreparerTitle(e.target.value)}
                                  style={{ width: '90%', padding: '1px 4px', border: '1px solid #3b82f6', borderRadius: '4px', textAlign: 'center', fontSize: '10.5px' }}
                                />
                              ) : (
                                preparerTitle
                              )}
                            </div>
                            {isBi && <div style={{ ...enStyle, fontWeight: 700 }}>Admin / HR Manager</div>}
                            <div style={{ fontSize: '10px', fontStyle: 'italic', color: '#475569' }}>
                              (ហត្ថលេខា និងឈ្មោះ){isBi ? ' / (Signature & Name)' : ''}
                            </div>
                            <div style={{ height: '42px' }} />
                            <div style={{ fontWeight: 700 }}>
                              {isEditMode ? (
                                <PersonAutoFillSelect
                                  employees={employees}
                                  valueName={preparerName}
                                  onSelectPerson={(emp) => setPreparerName(getEmployeeDisplayNameKh(emp))}
                                  placeholder="ជ្រើសអ្នករៀបចំ..."
                                />
                              ) : (
                                preparerName
                              )}
                            </div>
                          </td>

                          <td style={{ width: '34%', textAlign: 'center', verticalAlign: 'top' }}>
                            <div>
                              ធ្វើនៅ {signLocation || '......................'} ថ្ងៃទី {signParts.dayKh} ខែ {signParts.monthKh} ឆ្នាំ {signParts.yearKh}
                            </div>
                            {isBi && <div style={enStyle}>Done at {signLocation || '...'}, Date: {formatDateDDMMYYYY(signDate)}</div>}
                            <div style={{ fontWeight: 800 }}>{signatoryTitle}</div>
                            {isBi && <div style={{ ...enStyle, fontWeight: 700 }}>Company Director / Employer Representative</div>}
                            <div style={{ fontSize: '10px', fontStyle: 'italic', color: '#475569' }}>
                              (ហត្ថលេខា ឈ្មោះ និងត្រាក្រុមហ៊ុន){isBi ? ' / (Signature, Name & Stamp)' : ''}
                            </div>
                            <div style={{ height: '42px' }} />
                            <div style={{ fontWeight: 700 }}>{signatoryName}</div>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}

          {/* ==============================================================
              DOSSIER ATTACHMENTS 2, 3, 4 (MEETING MINUTES, WORKER NOTICE, EVIDENCE)
              ============================================================== */}
          {(activeDocTab === 'ALL' ||
            activeDocTab === 'MINUTES' ||
            activeDocTab === 'NOTICE' ||
            activeDocTab === 'EVIDENCE') && (
          <SuspensionDossierSheets
            visibleTab={
              activeDocTab === 'MINUTES' ||
              activeDocTab === 'NOTICE' ||
              activeDocTab === 'EVIDENCE'
                ? activeDocTab
                : 'ALL'
            }
            langMode={langMode}
            isEditMode={isEditMode}
            totalWorkersCount={counts.totalWorkers}
            femaleWorkersCount={counts.femaleWorkers}
            bodyFontCss={bodyFontCss}
            moulFontCss={moulFontCss}
            bodyPx={bodyPx}
            tablePx={tablePx}
            fontSizePt={fontSizePt}
            fitScale={fitScale}
            employees={employees}
            companyName={companyName}
            companyAddress={companyAddress}
            letterNo={letterNo}
            refNo={record.refNo}
            reasonCategory={reasonCategory}
            reasonText={reasonText}
            totalKh={totalKh}
            femaleKh={femaleKh}
            durationLabel={effectiveDuration}
            startDate={startDate}
            endDate={endDate}
            signLocation={signLocation}
            signDate={signDate}
            signatoryTitle={signatoryTitle}
            signatoryName={signatoryName}
            unionRepName={unionRepName}
            meetingMinutesDate={meetingMinutesDate}
            setMeetingMinutesDate={setMeetingMinutesDate}
            meetingLocation={meetingLocation}
            setMeetingLocation={setMeetingLocation}
            meetingTime={meetingTime}
            setMeetingTime={setMeetingTime}
            meetingAttendees={meetingAttendees}
            setMeetingAttendees={setMeetingAttendees}
            meetingAllowanceNote={meetingAllowanceNote}
            setMeetingAllowanceNote={setMeetingAllowanceNote}
            meetingResolutions={meetingResolutions}
            setMeetingResolutions={setMeetingResolutions}
            noticeRefNo={noticeRefNo}
            setNoticeRefNo={setNoticeRefNo}
            noticeDate={noticeDate}
            setNoticeDate={setNoticeDate}
            noticeBodyExtra={noticeBodyExtra}
            setNoticeBodyExtra={setNoticeBodyExtra}
            evidenceSummary={evidenceSummary}
            setEvidenceSummary={setEvidenceSummary}
            evidenceFiles={evidenceFiles}
            setEvidenceFiles={setEvidenceFiles}
            companyLogo={settings?.logoUrl}
          />
          )}
        </div>
      </div>
    </div>
  );
}
