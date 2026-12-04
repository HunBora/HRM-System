'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import * as XLSX from 'xlsx';
import Swal from 'sweetalert2';
import {
  WorkbookEmployeeSource,
  WorkbookWorkerForm,
  createBlankWorkbookWorker,
  employeeToWorkbookWorker,
} from '@/lib/workbookCertUtils';
import { generateWorkbookCertDocxBlob } from '@/lib/workbookCertDocx';
import {
  formatKhmerDateParts,
  getEmployeeDisplayNameKh,
  normalizeGenderKh,
  toKhmerDigits,
} from '@/lib/suspensionUtils';
import { PersonAutoFillSelect } from '@/components/SuspensionEmployeePicker';
import { WorkbookEmployeePicker } from '@/components/WorkbookEmployeePicker';
import { FactoryQuickSelector } from '@/components/FactoryProfileManager';
import { FactoryProfileItem } from '@/lib/factoryProfiles';

function safeParseWorkers(raw: string | null | undefined): WorkbookWorkerForm[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function toInputDate(val: string | Date | null | undefined): string {
  if (!val) return new Date().toISOString().split('T')[0];
  const d = new Date(val);
  if (isNaN(d.getTime())) return new Date().toISOString().split('T')[0];
  return d.toISOString().split('T')[0];
}

function CheckBoxGlyph({
  checked,
  label,
  editable,
  onClick,
}: {
  checked: boolean;
  label: string;
  editable: boolean;
  onClick?: () => void;
}) {
  return (
    <span
      onClick={editable ? onClick : undefined}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '3px',
        cursor: editable ? 'pointer' : 'default',
        userSelect: 'none',
        marginRight: '8px',
        padding: editable ? '0 3px' : '0',
        borderRadius: editable ? '3px' : '0',
        backgroundColor: editable && checked ? 'rgba(37, 99, 235, 0.08)' : 'transparent',
      }}
    >
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '12px',
          height: '12px',
          border: '1.2px solid #0f172a',
          fontSize: '10px',
          fontWeight: 900,
          lineHeight: 1,
          backgroundColor: '#ffffff',
          color: '#0f172a',
        }}
      >
        {checked ? '✓' : ''}
      </span>
      <span>{label}</span>
    </span>
  );
}

function DottedField({
  value,
  editable,
  onChange,
  minWidth = '110px',
  placeholder = '',
  align = 'left',
}: {
  value: string;
  editable: boolean;
  onChange: (val: string) => void;
  minWidth?: string;
  placeholder?: string;
  align?: 'left' | 'center';
}) {
  if (editable) {
    return (
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        style={{
          minWidth,
          width: 'auto',
          border: 'none',
          borderBottom: '1px solid #2563eb',
          backgroundColor: 'rgba(239, 246, 255, 0.7)',
          padding: '0 4px',
          fontSize: 'inherit',
          fontFamily: 'inherit',
          color: '#0f172a',
          textAlign: align,
          outline: 'none',
        }}
      />
    );
  }
  return (
    <span
      style={{
        display: 'inline-block',
        minWidth,
        borderBottom: '1px dotted #0f172a',
        padding: '0 6px',
        lineHeight: 1.25,
        textAlign: align,
        color: '#0f172a',
      }}
    >
      {value || '\u00A0'}
    </span>
  );
}

export default function WorkbookDetailClient({
  initialCertificate,
  employees,
  factories: initialFactories = [],
}: {
  initialCertificate: any;
  employees: WorkbookEmployeeSource[];
  factories?: FactoryProfileItem[];
}) {
  const [record, setRecord] = useState(initialCertificate);
  const [factoryList, setFactoryList] = useState<FactoryProfileItem[]>(initialFactories);
  const [selectedFactoryId, setSelectedFactoryId] = useState<string>(() => {
    const match = initialFactories.find(
      (f) => f.name.toLowerCase() === (initialCertificate.enterpriseName || '').toLowerCase()
    );
    return match?.id || '';
  });
  const [factoryHint, setFactoryHint] = useState<string | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [showAutoTickDrawer, setShowAutoTickDrawer] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isExportingDocx, setIsExportingDocx] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // Enterprise / Employer fields
  const [employerNameKh, setEmployerNameKh] = useState<string>(initialCertificate.employerNameKh || '');
  const [employerNameEn, setEmployerNameEn] = useState<string>(initialCertificate.employerNameEn || '');
  const [employerGender, setEmployerGender] = useState<'MALE' | 'FEMALE'>(
    initialCertificate.employerGender === 'FEMALE' ? 'FEMALE' : 'MALE'
  );
  const [employerNationality, setEmployerNationality] = useState<string>(
    initialCertificate.employerNationality || 'ខ្មែរ'
  );
  const [enterpriseName, setEnterpriseName] = useState<string>(initialCertificate.enterpriseName || '');
  const [enterpriseNature, setEnterpriseNature] = useState<string>(
    initialCertificate.enterpriseNature || 'ផលិតសម្លៀកបំពាក់'
  );
  const [tinNo, setTinNo] = useState<string>(initialCertificate.tinNo || '');
  const [registrationNo, setRegistrationNo] = useState<string>(initialCertificate.registrationNo || '');
  const [empHouseNo, setEmpHouseNo] = useState<string>(initialCertificate.empHouseNo || '');
  const [empStreet, setEmpStreet] = useState<string>(initialCertificate.empStreet || '');
  const [empBlock, setEmpBlock] = useState<string>(initialCertificate.empBlock || '');
  const [empVillage, setEmpVillage] = useState<string>(initialCertificate.empVillage || '');
  const [empCommune, setEmpCommune] = useState<string>(initialCertificate.empCommune || '');
  const [empDistrict, setEmpDistrict] = useState<string>(initialCertificate.empDistrict || '');
  const [empProvince, setEmpProvince] = useState<string>(initialCertificate.empProvince || 'ភ្នំពេញ');
  const [empPhone, setEmpPhone] = useState<string>(initialCertificate.empPhone || '');
  const [issueLocation, setIssueLocation] = useState<string>(
    initialCertificate.issueLocation || 'រាជធានីភ្នំពេញ'
  );
  const [issueDate, setIssueDate] = useState<string>(toInputDate(initialCertificate.issueDate));

  // Workers array
  const [workers, setWorkers] = useState<WorkbookWorkerForm[]>(() => {
    const parsed = safeParseWorkers(initialCertificate.workersJson);
    return parsed.length > 0 ? parsed : [createBlankWorkbookWorker()];
  });

  // Fit Page & View Controls
  const [fontSizePt, setFontSizePt] = useState<number>(10.5);
  const [fitScale, setFitScale] = useState<number>(1);
  const [showPhoto4x6, setShowPhoto4x6] = useState<boolean>(false);
  const [selectedPageIdx, setSelectedPageIdx] = useState<'ALL' | number>('ALL');

  const bodyFontCss = "'Khmer OS Siemreap', 'Siemreap', 'Times New Roman', serif";
  const moulFontCss = "'Khmer OS Muol Light', 'Moul', serif";
  const enSerifCss = "'Times New Roman', Georgia, serif";
  const bodyPx = Number((fontSizePt * 1.3333 * fitScale).toFixed(2));
  const titlePx = Number(((fontSizePt + 2.5) * 1.3333 * fitScale).toFixed(2));
  const subTitlePx = Number(((fontSizePt + 1) * 1.3333 * fitScale).toFixed(2));

  const issueParts = useMemo(() => formatKhmerDateParts(issueDate), [issueDate]);

  const visibleWorkers = useMemo(() => {
    if (selectedPageIdx === 'ALL') {
      return workers.map((w, idx) => ({ w, idx }));
    }
    const target = workers[selectedPageIdx];
    return target ? [{ w: target, idx: selectedPageIdx }] : [];
  }, [workers, selectedPageIdx]);

  const updateWorkerField = <K extends keyof WorkbookWorkerForm>(
    idx: number,
    field: K,
    value: WorkbookWorkerForm[K]
  ) => {
    setWorkers((prev) => {
      const next = [...prev];
      if (!next[idx]) return prev;
      next[idx] = { ...next[idx], [field]: value };
      return next;
    });
  };

  const handleReplaceWorkerByEmployee = (idx: number, emp: WorkbookEmployeeSource) => {
    const filled = employeeToWorkbookWorker(emp);
    setWorkers((prev) => {
      const next = [...prev];
      next[idx] = filled;
      return next;
    });
  };

  const handleApplyFactory = (f: FactoryProfileItem) => {
    setSelectedFactoryId(f.id);
    setEnterpriseName(f.name || '');
    setEnterpriseNature(f.enterpriseNature || 'ផលិតសម្លៀកបំពាក់');
    setTinNo(f.tinNo || '');
    setRegistrationNo(f.registrationNo || '');
    setEmployerNameKh(f.employerNameKh || '');
    setEmployerNameEn(f.employerNameEn || '');
    setEmployerGender(f.employerGender === 'FEMALE' ? 'FEMALE' : 'MALE');
    setEmployerNationality(f.employerNationality || 'ខ្មែរ');
    setEmpHouseNo(f.houseNo || '');
    setEmpStreet(f.street || '');
    setEmpBlock(f.block || '');
    setEmpVillage(f.village || '');
    setEmpCommune(f.commune || '');
    setEmpDistrict(f.district || '');
    setEmpProvince(f.province || 'ភ្នំពេញ');
    setEmpPhone(f.phone || '');
    setIssueLocation(f.issueLocation || 'រាជធានីភ្នំពេញ');
    setFactoryHint(`បាន Auto-Fill ព័ត៌មានរោងចក្រ "${f.name}" — កុំភ្លេចចុច "💾 រក្សាទុក"!`);
  };

  const handleSaveCurrentFactory = async () => {
    if (!enterpriseName.trim()) {
      Swal.fire({ icon: 'warning', title: 'សូមបញ្ចូលឈ្មោះរោងចក្រជាមុនសិន' });
      return;
    }
    const res = await fetch('/api/factories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: enterpriseName.trim(),
        enterpriseNature,
        tinNo,
        registrationNo,
        employerNameKh,
        employerNameEn,
        employerGender,
        employerNationality,
        houseNo: empHouseNo,
        street: empStreet,
        block: empBlock,
        village: empVillage,
        commune: empCommune,
        district: empDistrict,
        province: empProvince,
        phone: empPhone,
        issueLocation,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      Swal.fire({ icon: 'error', title: 'បរាជ័យ', text: data.error });
      return;
    }
    const saved: FactoryProfileItem = data.factory;
    setFactoryList((prev) => {
      const rest = prev.filter((p) => p.id !== saved.id && p.name !== saved.name);
      return [saved, ...rest];
    });
    setSelectedFactoryId(saved.id);
    setFactoryHint(`បានចងចាំរោងចក្រ "${saved.name}" សម្រាប់ Auto-Fill ថ្ងៃក្រោយ!`);
  };

  const handleSaveChanges = async () => {
    setIsSaving(true);
    try {
      const res = await fetch(`/api/workbooks/${record.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employerNameKh,
          employerNameEn,
          employerGender,
          employerNationality,
          enterpriseName,
          enterpriseNature,
          tinNo,
          registrationNo,
          empHouseNo,
          empStreet,
          empBlock,
          empVillage,
          empCommune,
          empDistrict,
          empProvince,
          empPhone,
          issueLocation,
          issueDate,
          workers,
        }),
      });
      if (!res.ok) throw new Error('បរាជ័យក្នុងការរក្សាទុក');
      const data = await res.json();
      setRecord(data.certificate);
      setIsEditMode(false);
      setSaveNotice('✓ បានរក្សាទុកវិញ្ញាបនបត្រមុខរបរដោយជោគជ័យ!');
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
      const targetWorkers = visibleWorkers.map((x) => x.w);
      const blob = await generateWorkbookCertDocxBlob({
        refNo: record.refNo,
        employerNameKh,
        employerNameEn,
        employerGender,
        employerNationality,
        enterpriseName,
        enterpriseNature,
        tinNo,
        registrationNo,
        empHouseNo,
        empStreet,
        empBlock,
        empVillage,
        empCommune,
        empDistrict,
        empProvince,
        empPhone,
        issueLocation,
        issueDate,
        workers: targetWorkers,
        fontSizePt,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Cambodian_Employment_Cert_${record.refNo}.docx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      Swal.fire({ icon: 'error', title: 'Export Word Failed', text: err.message });
    } finally {
      setIsExportingDocx(false);
    }
  };

  const handleExportPdf = async () => {
    const wasEdit = isEditMode;
    if (wasEdit) {
      setIsEditMode(false);
      await new Promise((r) => setTimeout(r, 120));
    }
    setIsExportingPdf(true);
    try {
      const html2canvas = (await import('html2canvas')).default;
      const { jsPDF } = await import('jspdf');
      const sheets = Array.from(document.querySelectorAll('.workbook-print-sheet')) as HTMLElement[];
      if (sheets.length === 0) throw new Error('No pages to export');

      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      for (let i = 0; i < sheets.length; i++) {
        const canvas = await html2canvas(sheets[i], {
          scale: 2.5,
          useCORS: true,
          backgroundColor: '#ffffff',
        });
        if (i > 0) pdf.addPage('a4', 'portrait');
        const ratio = Math.min(210 / canvas.width, 297 / canvas.height);
        const w = canvas.width * ratio;
        const h = canvas.height * ratio;
        pdf.addImage(canvas.toDataURL('image/png'), 'PNG', (210 - w) / 2, 0, w, h);
      }
      pdf.save(`Cambodian_Employment_Cert_${record.refNo}.pdf`);
    } catch (err: any) {
      Swal.fire({ icon: 'error', title: 'Export PDF Failed', text: err.message });
    } finally {
      setIsExportingPdf(false);
      if (wasEdit) setIsEditMode(true);
    }
  };

  const handleExportExcel = () => {
    try {
      const exportRows = workers.map((w, i) => ({
        'ល.រ': i + 1,
        'អត្តលេខ (ID)': w.employeeId,
        'ឈ្មោះខ្មែរ': w.nameKh,
        'Name in Latin': w.nameEn,
        'ភេទ': w.gender === 'FEMALE' ? 'ស្រី / Female' : 'ប្រុស / Male',
        'អត្តសញ្ញាណប័ណ្ណ': w.nationalId,
        'ថ្ងៃខែឆ្នាំកំណើត': `${w.dobDay}/${w.dobMonth}/${w.dobYear}`,
        'លេខទូរស័ព្ទ': w.phone,
        'ស្ថានភាពគ្រួសារ': w.maritalStatus,
        'ប្តី/ប្រពន្ធ': w.marriedTo,
        'មុខងារ-តួនាទី': w.position,
        'ប្រាក់ខែ': w.monthlySalary,
        'ថ្ងៃចូលធ្វើការ': w.startWorkingDate,
      }));
      const ws = XLSX.utils.json_to_sheet(exportRows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Employment Certificates');
      XLSX.writeFile(wb, `Cambodian_Employment_Cert_${record.refNo}.xlsx`);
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxWidth: '1320px', margin: '0 auto', padding: '12px' }}>
      <style>{`
        @page {
          size: A4 portrait;
          margin: 0;
        }
        @media print {
          body * {
            visibility: hidden !important;
          }
          .no-print, .no-print * {
            display: none !important;
          }
          #workbook-official-doc, #workbook-official-doc * {
            visibility: visible !important;
          }
          #workbook-official-doc {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            background: #ffffff !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          .workbook-canvas-bg {
            background: #ffffff !important;
            padding: 0 !important;
          }
          .workbook-print-sheet {
            box-shadow: none !important;
            margin: 0 !important;
            border: none !important;
            width: 210mm !important;
            min-height: 296mm !important;
            break-after: page !important;
            page-break-after: always !important;
          }
          .workbook-print-sheet:last-child {
            break-after: auto !important;
            page-break-after: auto !important;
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
          <Link href="/dashboard/workbooks" style={{ padding: '7px 12px', backgroundColor: '#f1f5f9', borderRadius: '7px', color: '#334155', fontSize: '12px', fontWeight: 700 }}>
            ← ត្រឡប់ក្រោយ
          </Link>
          <h1 style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0, color: '#0f172a' }} className="kh-text">
            វិញ្ញាបនបត្រមុខរបរ៖ {record.refNo}
          </h1>
          <span style={{ backgroundColor: '#dcfce7', color: '#15803d', padding: '2px 9px', borderRadius: '12px', fontSize: '11.5px', fontWeight: 700 }}>
            🪪 សរុប {toKhmerDigits(workers.length)} ទំព័រ/នាក់
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}>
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
            ☑️ Auto-Tick បុគ្គលិក ({workers.length})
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

          <button type="button" onClick={handleExportWord} disabled={isExportingDocx} style={{ padding: '8px 12px', backgroundColor: '#0284c7', color: '#ffffff', borderRadius: '7px', fontWeight: 700, fontSize: '12px' }}>
            {isExportingDocx ? 'កំពុងបង្កើត Word...' : '📝 Word (.docx)'}
          </button>
          <button type="button" onClick={handleExportPdf} disabled={isExportingPdf} style={{ padding: '8px 12px', backgroundColor: '#dc2626', color: '#ffffff', borderRadius: '7px', fontWeight: 700, fontSize: '12px' }}>
            {isExportingPdf ? 'កំពុងបង្កើត PDF...' : '📄 PDF (Fit Page)'}
          </button>
          <button type="button" onClick={handleExportExcel} style={{ padding: '8px 12px', backgroundColor: '#16a34a', color: '#ffffff', borderRadius: '7px', fontWeight: 700, fontSize: '12px' }}>
            📊 Excel (.xlsx)
          </button>
          <button type="button" onClick={handlePrint} style={{ padding: '8px 14px', backgroundColor: '#4f46e5', color: '#ffffff', borderRadius: '7px', fontWeight: 700, fontSize: '12px' }}>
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
          <strong>📐 Fit Page Setup:</strong>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span>បង្ហាញ៖</span>
            <select
              value={selectedPageIdx === 'ALL' ? 'ALL' : String(selectedPageIdx)}
              onChange={(e) => setSelectedPageIdx(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))}
              style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
            >
              <option value="ALL">ទាំងអស់ ({workers.length} នាក់)</option>
              {workers.map((w, i) => (
                <option key={w.rowId} value={String(i)}>
                  {i + 1}. {w.nameKh || w.nameEn || 'Manual'}
                </option>
              ))}
            </select>
          </label>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span>ទំហំអក្សរ (Khmer OS Siemreap):</span>
            <select
              value={fontSizePt}
              onChange={(e) => setFontSizePt(Number(e.target.value))}
              style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
            >
              <option value={9.5}>9.5pt (Compact)</option>
              <option value={10}>10pt</option>
              <option value={10.5}>10.5pt (ស្តង់ដារក្រសួង)</option>
              <option value={11}>11pt</option>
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
              <option value={0.95}>95% Fit</option>
              <option value={0.9}>90% Tight Fit</option>
            </select>
          </label>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}>
            <input type="checkbox" checked={showPhoto4x6} onChange={(e) => setShowPhoto4x6(e.target.checked)} />
            <span>បង្ហាញរូបថតបុគ្គលិក 4x6 អូតូ</span>
          </label>
        </div>

        <button
          type="button"
          onClick={handleSaveChanges}
          disabled={isSaving}
          style={{ padding: '5px 14px', backgroundColor: '#16a34a', color: '#ffffff', borderRadius: '6px', fontWeight: 700, fontSize: '12px' }}
        >
          {isSaving ? 'កំពុងរក្សាទុក...' : '💾 រក្សាទុក'}
        </button>
      </div>

      {factoryList.length > 0 || isEditMode ? (
        <div className="no-print">
          <FactoryQuickSelector
            factories={factoryList}
            selectedFactoryId={selectedFactoryId}
            autoMatchedHint={factoryHint}
            onSelectFactory={handleApplyFactory}
            onSaveCurrentAsFactory={handleSaveCurrentFactory}
          />
        </div>
      ) : null}

      {saveNotice && (
        <div className="no-print" style={{ backgroundColor: '#dcfce7', color: '#166534', padding: '10px 16px', borderRadius: '8px', border: '1px solid #86efac', fontWeight: 700, fontSize: '13px' }}>
          {saveNotice}
        </div>
      )}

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
            <strong>✏️ Live Edit Mode៖</strong> ចុច Tick ប្រអប់ភេទ/ស្ថានភាពគ្រួសារ/ទំនាក់ទំនងអាសន្ន ឬកែទិន្នន័យគ្រប់បន្ទាត់ចុចៗផ្ទាល់លើទម្រង់!
          </div>
            <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={() => setWorkers((prev) => [...prev, createBlankWorkbookWorker()])}
              style={{ padding: '6px 12px', backgroundColor: '#2563eb', color: '#ffffff', borderRadius: '6px', fontWeight: 700, fontSize: '12px' }}
            >
              + បន្ថែមទំព័រទទេ
            </button>
            <button
              type="button"
              onClick={handleSaveChanges}
              disabled={isSaving}
              style={{ padding: '6px 16px', backgroundColor: '#16a34a', color: '#ffffff', borderRadius: '6px', fontWeight: 700, fontSize: '12.5px' }}
            >
              {isSaving ? 'កំពុងរក្សាទុក...' : '💾 រក្សាទុក'}
            </button>
          </div>
        </div>
      )}

      {showAutoTickDrawer && (
        <div className="no-print">
          <WorkbookEmployeePicker
            employees={employees}
            selectedWorkers={workers}
            onChangeWorkers={setWorkers}
          />
        </div>
      )}

      {/* Printable A4 Portrait Pages */}
      <div className="workbook-canvas-bg" style={{ backgroundColor: '#64748b', padding: '24px 12px', borderRadius: '12px', overflowX: 'auto' }}>
        <div id="workbook-official-doc" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '24px' }}>
          {visibleWorkers.map(({ w, idx }) => (
            <div
              key={w.rowId}
              className="workbook-print-sheet"
              style={{
                backgroundColor: '#ffffff',
                width: '210mm',
                minHeight: '296mm',
                padding: '12mm 14mm',
                boxSizing: 'border-box',
                boxShadow: '0 10px 28px rgba(0,0,0,0.25)',
                color: '#0f172a',
                fontFamily: bodyFontCss,
                fontSize: `${bodyPx}px`,
                lineHeight: 1.62,
                position: 'relative',
              }}
            >
              {/* In-page Auto-fill Worker Selector & Delete Bar in Edit Mode */}
              {isEditMode && (
                <div
                  className="no-print"
                  style={{
                    backgroundColor: '#eff6ff',
                    border: '1px dashed #3b82f6',
                    borderRadius: '8px',
                    padding: '8px 10px',
                    marginBottom: '10px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    flexWrap: 'wrap',
                    fontSize: '11.5px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '240px' }}>
                    <strong style={{ color: '#1e40af', whiteSpace: 'nowrap' }}>
                      ⚡ ទំព័រទី {idx + 1} — Auto-fill តាមឈ្មោះ៖
                    </strong>
                    <div style={{ flex: 1 }}>
                      <PersonAutoFillSelect
                        employees={employees}
                        valueName={w.nameKh}
                        onSelectPerson={(emp) => handleReplaceWorkerByEmployee(idx, emp as WorkbookEmployeeSource)}
                        placeholder="🔍 វាយឈ្មោះកម្មករ ដើម្បី Auto-Tick & Auto-Fill..."
                      />
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ width: '180px' }}>
                      <PersonAutoFillSelect
                        employees={employees}
                        valueName={employerNameKh}
                        onSelectPerson={(emp) => {
                          setEmployerNameKh(getEmployeeDisplayNameKh(emp));
                          setEmployerNameEn(`${emp.firstNameEn || ''} ${emp.lastNameEn || ''}`.trim());
                          setEmployerGender(normalizeGenderKh(emp.gender) === 'ស្រី' ? 'FEMALE' : 'MALE');
                        }}
                        placeholder="👤 Auto-fill តំណាងក្រុមហ៊ុន..."
                      />
                    </div>
                    {workers.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setWorkers((prev) => prev.filter((_, i) => i !== idx))}
                        style={{ padding: '4px 9px', backgroundColor: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '5px', fontWeight: 700 }}
                      >
                        🗑️ លុបទំព័រ
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Header: Title + Top-Right 4x6 Photo Box */}
              <div style={{ position: 'relative', minHeight: '102px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', marginBottom: '6px' }}>
                <div style={{ paddingRight: '105px', paddingLeft: '105px', textAlign: 'center' }}>
                  <div style={{ fontFamily: moulFontCss, fontSize: `${titlePx}px`, fontWeight: 400, lineHeight: 1.45 }}>
                    វិញ្ញាបនបត្រមុខរបរកម្មករនិយោជិតខ្មែរ
                  </div>
                  <div style={{ fontFamily: enSerifCss, fontSize: `${subTitlePx}px`, fontWeight: 700, letterSpacing: '0.4px' }}>
                    CAMBODIAN EMPLOYMENT CERTIFICATE
                  </div>
                </div>

                {/* 4x6 Photo / Stamp Box */}
                <div
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: 0,
                    width: '88px',
                    height: '112px',
                    border: '1.4px solid #0f172a',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    padding: '4px',
                    boxSizing: 'border-box',
                    fontSize: `${Number((bodyPx * 0.72).toFixed(2))}px`,
                    lineHeight: 1.35,
                    backgroundColor: '#ffffff',
                    overflow: 'hidden',
                  }}
                >
                  {showPhoto4x6 && w.photoUrl ? (
                    <img
                      src={w.photoUrl}
                      alt={w.nameKh}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <>
                      <div>បិទរូបថត 4x6</div>
                      <div>ដោយបោះត្រា</div>
                      <div>របស់រោងចក្រ</div>
                      <div>សហគ្រាសពីលើ</div>
                      <div>រូបថត</div>
                    </>
                  )}
                </div>
              </div>

              {/* Employer / Enterprise Section */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', marginBottom: '8px' }}>
                <div>
                  ខ្ញុំឈ្មោះជាភាសាខ្មែរ{' '}
                  <DottedField value={employerNameKh} editable={isEditMode} onChange={setEmployerNameKh} minWidth="185px" />{' '}
                  <span style={{ fontFamily: enSerifCss }}>Name in Latin</span>{' '}
                  <DottedField value={employerNameEn} editable={isEditMode} onChange={setEmployerNameEn} minWidth="185px" />
                </div>

                <div>
                  <CheckBoxGlyph
                    checked={employerGender === 'MALE'}
                    label="ប្រុស/Male"
                    editable={isEditMode}
                    onClick={() => setEmployerGender('MALE')}
                  />
                  <CheckBoxGlyph
                    checked={employerGender === 'FEMALE'}
                    label="ស្រី/Female"
                    editable={isEditMode}
                    onClick={() => setEmployerGender('FEMALE')}
                  />
                  <span>សញ្ជាតិ/Nationality </span>
                  <DottedField value={employerNationality} editable={isEditMode} onChange={setEmployerNationality} minWidth="195px" />
                </div>

                <div>
                  ជាម្ចាស់ ឬតំណាងរោងចក្រ សហគ្រាស/<span style={{ fontFamily: enSerifCss }}>is the owner or representative of Enterprise</span>{' '}
                  <DottedField value={enterpriseName} editable={isEditMode} onChange={setEnterpriseName} minWidth="180px" />
                </div>

                <div>
                  ប្រភេទសហគ្រាស/<span style={{ fontFamily: enSerifCss }}>Nature of Enterprise</span>{' '}
                  <DottedField value={enterpriseNature} editable={isEditMode} onChange={setEnterpriseNature} minWidth="260px" />
                </div>

                <div>
                  មានលេខអត្តសញ្ញាណកម្មសារពើពន្ធ (<span style={{ fontFamily: enSerifCss }}>TIN</span>){' '}
                  <DottedField value={tinNo} editable={isEditMode} onChange={setTinNo} minWidth="290px" />
                </div>

                <div>
                  មានលេខចុះបញ្ជីពាណិជ្ជកម្ម/<span style={{ fontFamily: enSerifCss }}>Registration No.</span>{' '}
                  <DottedField value={registrationNo} editable={isEditMode} onChange={setRegistrationNo} minWidth="290px" />
                </div>

                <div>
                  ដែលមានអាសយដ្ឋាន/<span style={{ fontFamily: enSerifCss }}>Address:</span> ផ្ទះលេខ/<span style={{ fontFamily: enSerifCss }}>No.</span>{' '}
                  <DottedField value={empHouseNo} editable={isEditMode} onChange={setEmpHouseNo} minWidth="60px" />{' '}
                  ផ្លូវ/<span style={{ fontFamily: enSerifCss }}>St.</span>{' '}
                  <DottedField value={empStreet} editable={isEditMode} onChange={setEmpStreet} minWidth="75px" />{' '}
                  ក្រុម/<span style={{ fontFamily: enSerifCss }}>Block</span>{' '}
                  <DottedField value={empBlock} editable={isEditMode} onChange={setEmpBlock} minWidth="55px" />{' '}
                  ភូមិ/<span style={{ fontFamily: enSerifCss }}>Village</span>{' '}
                  <DottedField value={empVillage} editable={isEditMode} onChange={setEmpVillage} minWidth="95px" />
                </div>

                <div>
                  ឃុំ-សង្កាត់/<span style={{ fontFamily: enSerifCss }}>Commune</span>{' '}
                  <DottedField value={empCommune} editable={isEditMode} onChange={setEmpCommune} minWidth="150px" />{' '}
                  ក្រុង-ស្រុក-ខណ្ឌ/<span style={{ fontFamily: enSerifCss }}>District</span>{' '}
                  <DottedField value={empDistrict} editable={isEditMode} onChange={setEmpDistrict} minWidth="150px" />
                </div>

                <div>
                  រាជធានី-ខេត្ត/<span style={{ fontFamily: enSerifCss }}>Province</span>{' '}
                  <DottedField value={empProvince} editable={isEditMode} onChange={setEmpProvince} minWidth="150px" />{' '}
                  លេខទូរស័ព្ទ/<span style={{ fontFamily: enSerifCss }}>Telephone No.</span>{' '}
                  <DottedField value={empPhone} editable={isEditMode} onChange={setEmpPhone} minWidth="150px" /> ។
                </div>
              </div>

              {/* Section Divider: សូមបញ្ជាក់ថា / CERTIFIED THAT */}
              <div style={{ textAlign: 'center', margin: '6px 0 8px 0' }}>
                <div style={{ fontFamily: moulFontCss, fontSize: `${subTitlePx}px`, fontWeight: 400, lineHeight: 1.4 }}>
                  សូមបញ្ជាក់ថា
                </div>
                <div style={{ fontFamily: enSerifCss, fontSize: `${bodyPx}px`, fontWeight: 700 }}>
                  CERTIFIED THAT
                </div>
              </div>

              {/* Employee Details 1-5 */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', marginBottom: '8px' }}>
                <div>
                  ១. ឈ្មោះជាភាសាខ្មែរ{' '}
                  <DottedField value={w.nameKh} editable={isEditMode} onChange={(val) => updateWorkerField(idx, 'nameKh', val)} minWidth="185px" />{' '}
                  <span style={{ fontFamily: enSerifCss }}>Name in Latin</span>{' '}
                  <DottedField value={w.nameEn} editable={isEditMode} onChange={(val) => updateWorkerField(idx, 'nameEn', val)} minWidth="195px" />
                </div>

                <div>
                  ២.{' '}
                  <CheckBoxGlyph
                    checked={w.gender === 'MALE'}
                    label="ប្រុស/Male"
                    editable={isEditMode}
                    onClick={() => updateWorkerField(idx, 'gender', 'MALE')}
                  />
                  <CheckBoxGlyph
                    checked={w.gender === 'FEMALE'}
                    label="ស្រី/Female"
                    editable={isEditMode}
                    onClick={() => updateWorkerField(idx, 'gender', 'FEMALE')}
                  />
                  <span>លេខអត្តសញ្ញាណប័ណ្ណសញ្ជាតិខ្មែរ/<span style={{ fontFamily: enSerifCss }}>ID No.</span> </span>
                  <DottedField value={w.nationalId} editable={isEditMode} onChange={(val) => updateWorkerField(idx, 'nationalId', val)} minWidth="175px" />
                </div>

                <div>
                  ៣. ថ្ងៃខែឆ្នាំកំណើត/<span style={{ fontFamily: enSerifCss }}>Date of Birth:</span> ថ្ងៃទី/<span style={{ fontFamily: enSerifCss }}>Day</span>{' '}
                  <DottedField value={w.dobDay} editable={isEditMode} onChange={(val) => updateWorkerField(idx, 'dobDay', val)} minWidth="48px" align="center" />{' '}
                  ខែ/<span style={{ fontFamily: enSerifCss }}>Month</span>{' '}
                  <DottedField value={w.dobMonth} editable={isEditMode} onChange={(val) => updateWorkerField(idx, 'dobMonth', val)} minWidth="48px" align="center" />{' '}
                  ឆ្នាំ/<span style={{ fontFamily: enSerifCss }}>Year</span>{' '}
                  <DottedField value={w.dobYear} editable={isEditMode} onChange={(val) => updateWorkerField(idx, 'dobYear', val)} minWidth="75px" align="center" />
                </div>

                <div style={{ paddingLeft: '20px' }}>
                  ដែលមានអាសយដ្ឋានស្នាក់នៅបច្ចុប្បន្ន/<span style={{ fontFamily: enSerifCss }}>Current Address:</span> ផ្ទះលេខ/<span style={{ fontFamily: enSerifCss }}>No.</span>{' '}
                  <DottedField value={w.houseNo} editable={isEditMode} onChange={(val) => updateWorkerField(idx, 'houseNo', val)} minWidth="46px" />{' '}
                  ផ្លូវ/<span style={{ fontFamily: enSerifCss }}>St.</span>{' '}
                  <DottedField value={w.street} editable={isEditMode} onChange={(val) => updateWorkerField(idx, 'street', val)} minWidth="60px" />
                </div>

                <div style={{ paddingLeft: '20px' }}>
                  ក្រុម/<span style={{ fontFamily: enSerifCss }}>Block</span>{' '}
                  <DottedField value={w.block} editable={isEditMode} onChange={(val) => updateWorkerField(idx, 'block', val)} minWidth="45px" />{' '}
                  ភូមិ/<span style={{ fontFamily: enSerifCss }}>Village</span>{' '}
                  <DottedField value={w.village} editable={isEditMode} onChange={(val) => updateWorkerField(idx, 'village', val)} minWidth="110px" />{' '}
                  ឃុំ-សង្កាត់/<span style={{ fontFamily: enSerifCss }}>Commune</span>{' '}
                  <DottedField value={w.commune} editable={isEditMode} onChange={(val) => updateWorkerField(idx, 'commune', val)} minWidth="125px" />
                </div>

                <div style={{ paddingLeft: '20px' }}>
                  ក្រុង-ស្រុក-ខណ្ឌ/<span style={{ fontFamily: enSerifCss }}>District</span>{' '}
                  <DottedField value={w.district} editable={isEditMode} onChange={(val) => updateWorkerField(idx, 'district', val)} minWidth="110px" />{' '}
                  រាជធានី-ខេត្ត/<span style={{ fontFamily: enSerifCss }}>Province</span>{' '}
                  <DottedField value={w.province} editable={isEditMode} onChange={(val) => updateWorkerField(idx, 'province', val)} minWidth="105px" />{' '}
                  លេខទូរស័ព្ទ/<span style={{ fontFamily: enSerifCss }}>Telephone No.</span>{' '}
                  <DottedField value={w.phone} editable={isEditMode} onChange={(val) => updateWorkerField(idx, 'phone', val)} minWidth="95px" /> ។
                </div>

                <div>
                  ៤. ស្ថានភាពគ្រួសារ/<span style={{ fontFamily: enSerifCss }}>Marital Status:</span>{' '}
                  <CheckBoxGlyph
                    checked={w.maritalStatus === 'SINGLE'}
                    label="នៅលីវ/Single"
                    editable={isEditMode}
                    onClick={() => updateWorkerField(idx, 'maritalStatus', 'SINGLE')}
                  />
                  <CheckBoxGlyph
                    checked={w.maritalStatus === 'DIVORCE'}
                    label="លែងលះ/Divorce"
                    editable={isEditMode}
                    onClick={() => updateWorkerField(idx, 'maritalStatus', 'DIVORCE')}
                  />
                  <CheckBoxGlyph
                    checked={w.maritalStatus === 'MARRIED'}
                    label="រៀបការនឹងឈ្មោះ/Married to"
                    editable={isEditMode}
                    onClick={() => updateWorkerField(idx, 'maritalStatus', 'MARRIED')}
                  />
                  <DottedField value={w.marriedTo} editable={isEditMode} onChange={(val) => updateWorkerField(idx, 'marriedTo', val)} minWidth="130px" />{' '}
                  លេខទូរស័ព្ទ/<span style={{ fontFamily: enSerifCss }}>Telephone No.</span>{' '}
                  <DottedField value={w.spousePhone} editable={isEditMode} onChange={(val) => updateWorkerField(idx, 'spousePhone', val)} minWidth="115px" />
                </div>

                <div>
                  ៥. ព័ត៌មានទំនាក់ទំនងក្នុងករណីមានអាសន្ន/<span style={{ fontFamily: enSerifCss }}>Emergency Contact:</span> ឈ្មោះ/<span style={{ fontFamily: enSerifCss }}>Name</span>{' '}
                  <DottedField value={w.emergencyName} editable={isEditMode} onChange={(val) => updateWorkerField(idx, 'emergencyName', val)} minWidth="165px" />
                </div>

                <div style={{ paddingLeft: '20px' }}>
                  ត្រូវជា/<span style={{ fontFamily: enSerifCss }}>Relationship</span>{' '}
                  <CheckBoxGlyph
                    checked={w.emergencyRel === 'SPOUSE'}
                    label="ប្តីប្រពន្ធ/Spouse"
                    editable={isEditMode}
                    onClick={() => updateWorkerField(idx, 'emergencyRel', 'SPOUSE')}
                  />
                  <CheckBoxGlyph
                    checked={w.emergencyRel === 'PARENT'}
                    label="ឪពុកម្តាយ/Parent"
                    editable={isEditMode}
                    onClick={() => updateWorkerField(idx, 'emergencyRel', 'PARENT')}
                  />
                  <CheckBoxGlyph
                    checked={w.emergencyRel === 'SIBLING'}
                    label="បងប្អូន/Sibling"
                    editable={isEditMode}
                    onClick={() => updateWorkerField(idx, 'emergencyRel', 'SIBLING')}
                  />
                  <CheckBoxGlyph
                    checked={w.emergencyRel === 'OTHER'}
                    label="ផ្សេងៗ/Other"
                    editable={isEditMode}
                    onClick={() => updateWorkerField(idx, 'emergencyRel', 'OTHER')}
                  />
                  {(isEditMode || w.emergencyRel === 'OTHER') && (
                    <DottedField value={w.emergencyRelOther} editable={isEditMode} onChange={(val) => updateWorkerField(idx, 'emergencyRelOther', val)} minWidth="65px" />
                  )}
                </div>

                <div style={{ paddingLeft: '20px' }}>
                  ដែលមានអាសយដ្ឋានស្នាក់នៅបច្ចុប្បន្ន/<span style={{ fontFamily: enSerifCss }}>Current Address:</span> ផ្ទះលេខ/<span style={{ fontFamily: enSerifCss }}>No.</span>{' '}
                  <DottedField value={w.emgHouseNo} editable={isEditMode} onChange={(val) => updateWorkerField(idx, 'emgHouseNo', val)} minWidth="46px" />{' '}
                  ផ្លូវ/<span style={{ fontFamily: enSerifCss }}>St.</span>{' '}
                  <DottedField value={w.emgStreet} editable={isEditMode} onChange={(val) => updateWorkerField(idx, 'emgStreet', val)} minWidth="58px" />{' '}
                  ក្រុម/<span style={{ fontFamily: enSerifCss }}>Block</span>{' '}
                  <DottedField value={w.emgBlock} editable={isEditMode} onChange={(val) => updateWorkerField(idx, 'emgBlock', val)} minWidth="42px" />{' '}
                  ភូមិ/<span style={{ fontFamily: enSerifCss }}>Village</span>{' '}
                  <DottedField value={w.emgVillage} editable={isEditMode} onChange={(val) => updateWorkerField(idx, 'emgVillage', val)} minWidth="90px" />
                </div>

                <div style={{ paddingLeft: '20px' }}>
                  ឃុំ-សង្កាត់/<span style={{ fontFamily: enSerifCss }}>Commune</span>{' '}
                  <DottedField value={w.emgCommune} editable={isEditMode} onChange={(val) => updateWorkerField(idx, 'emgCommune', val)} minWidth="105px" />{' '}
                  ក្រុង-ស្រុក-ខណ្ឌ/<span style={{ fontFamily: enSerifCss }}>District</span>{' '}
                  <DottedField value={w.emgDistrict} editable={isEditMode} onChange={(val) => updateWorkerField(idx, 'emgDistrict', val)} minWidth="105px" />{' '}
                  រាជធានី-ខេត្ត/<span style={{ fontFamily: enSerifCss }}>Province</span>{' '}
                  <DottedField value={w.emgProvince} editable={isEditMode} onChange={(val) => updateWorkerField(idx, 'emgProvince', val)} minWidth="90px" />
                </div>

                <div style={{ paddingLeft: '20px' }}>
                  លេខទូរស័ព្ទខ្សែទី១/<span style={{ fontFamily: enSerifCss }}>1st Telephone No.</span>{' '}
                  <DottedField value={w.emgPhone1} editable={isEditMode} onChange={(val) => updateWorkerField(idx, 'emgPhone1', val)} minWidth="115px" />{' '}
                  លេខទូរស័ព្ទខ្សែទី២/<span style={{ fontFamily: enSerifCss }}>2nd Telephone No.</span>{' '}
                  <DottedField value={w.emgPhone2} editable={isEditMode} onChange={(val) => updateWorkerField(idx, 'emgPhone2', val)} minWidth="115px" /> ។
                </div>
              </div>

              {/* Recruitment & Salary */}
              <div style={{ marginBottom: '8px' }}>
                ត្រូវបានជ្រើសរើសឱ្យបំពេញមុខងារ-តួនាទីជា/<span style={{ fontFamily: enSerifCss }}>is recruited as</span>{' '}
                <DottedField value={w.position} editable={isEditMode} onChange={(val) => updateWorkerField(idx, 'position', val)} minWidth="140px" />{' '}
                ដោយមានប្រាក់ឈ្នួលប្រចាំខែចំនួន/<span style={{ fontFamily: enSerifCss }}>with monthly salary of</span>{' '}
                <DottedField value={w.monthlySalary} editable={isEditMode} onChange={(val) => updateWorkerField(idx, 'monthlySalary', val)} minWidth="95px" />{' '}
                ថ្ងៃ/ខែ/ឆ្នាំចូលធ្វើការ/<span style={{ fontFamily: enSerifCss }}>Start Working Date</span>{' '}
                <DottedField value={w.startWorkingDate} editable={isEditMode} onChange={(val) => updateWorkerField(idx, 'startWorkingDate', val)} minWidth="105px" align="center" />{' '}
                នៅក្នុងរោងចក្រ សហគ្រាសរបស់យើងខ្ញុំ។
              </div>

              {/* Closing & Signature */}
              <div style={{ marginBottom: '12px' }}>
                <div>វិញ្ញាបនបត្រនេះចេញជូនសាមីខ្លួន ដើម្បីស្នើសុំធ្វើសៀវភៅការងារ និងបណ្ណសម្គាល់កម្មករនិយោជិតខ្មែរ។</div>
                <div style={{ fontFamily: enSerifCss }}>
                  This certificate is issued for the concerned person to apply for Cambodian Employment Book and Worker Card.
                </div>
              </div>

              <div style={{ textAlign: 'right', paddingRight: '12px' }}>
                <div>
                  <DottedField value={issueLocation} editable={isEditMode} onChange={setIssueLocation} minWidth="135px" align="center" />{' '}
                  ថ្ងៃទី{' '}
                  <DottedField value={issueParts.dayKh} editable={false} onChange={() => {}} minWidth="38px" align="center" />{' '}
                  ខែ{' '}
                  <DottedField value={issueParts.monthKh} editable={false} onChange={() => {}} minWidth="65px" align="center" />{' '}
                  ឆ្នាំ{' '}
                  <DottedField value={toKhmerDigits(issueParts.year)} editable={false} onChange={() => {}} minWidth="50px" align="center" />
                </div>
                {isEditMode && (
                  <div className="no-print" style={{ marginTop: '3px' }}>
                    <input
                      type="date"
                      value={issueDate}
                      onChange={(e) => setIssueDate(e.target.value)}
                      style={{ padding: '2px 6px', border: '1px solid #3b82f6', borderRadius: '4px', fontSize: '11px' }}
                    />
                  </div>
                )}
                <div style={{ fontFamily: moulFontCss, fontSize: `${bodyPx}px`, fontWeight: 400, marginTop: '4px' }}>
                  ហត្ថលេខា និងត្រារោងចក្រ សហគ្រាស
                </div>
                <div style={{ fontFamily: enSerifCss, fontSize: `${bodyPx}px` }}>
                  Signature and Stamp of Enterprise
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
