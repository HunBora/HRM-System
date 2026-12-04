'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Swal from 'sweetalert2';
import {
  EmployeeSource,
  SuspensionEmployeeRow,
  calculateSuspensionDuration,
  computeWorkerCounts,
  DEFAULT_SUSPENSION_ATTACHMENTS,
  getEmployeeDisplayNameKh,
  MLVT_REASON_PRESETS,
  SUSPENSION_STATUS_MAP,
  toKhmerDigits,
} from '@/lib/suspensionUtils';
import {
  PersonAutoFillSelect,
  SuspensionEmployeePicker,
} from '@/components/SuspensionEmployeePicker';
import { FactoryQuickSelector } from '@/components/FactoryProfileManager';
import {
  FactoryProfileItem,
  buildFallbackFactoryFromSettings,
  formatFactoryFullAddress,
  getDefaultFactory,
  matchFactoryByDepartment,
} from '@/lib/factoryProfiles';

export interface SuspensionRecord {
  id: string;
  refNo: string;
  companyName: string;
  letterNo?: string | null;
  companyAddress?: string | null;
  enterpriseRegNo?: string | null;
  enterpriseRegDate?: string | null;
  meetingMinutesDate?: string | null;
  recipientType: string;
  recipientTitle: string;
  provinceName?: string | null;
  representativeName?: string | null;
  representativeRole?: string | null;
  reasonCategory: string;
  reasonText: string;
  startDate: string | Date;
  endDate: string | Date;
  durationLabel?: string | null;
  totalWorkers: number;
  femaleWorkers: number;
  maleWorkers: number;
  page2Orientation: string;
  status: string;
  createdAt: string | Date;
}

export default function SuspensionClient({
  initialSuspensions,
  employees,
  settings,
  defaultContractInfo,
  factories: initialFactories = [],
}: {
  initialSuspensions: SuspensionRecord[];
  employees: EmployeeSource[];
  settings?: any;
  defaultContractInfo?: {
    companyAddress?: string | null;
    representative?: string | null;
    representativeRole?: string | null;
  } | null;
  factories?: FactoryProfileItem[];
  userRole?: string;
}) {
  const router = useRouter();
  const [suspensions, setSuspensions] = useState<SuspensionRecord[]>(initialSuspensions);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [factoryList, setFactoryList] = useState<FactoryProfileItem[]>(() => {
    const list = [...initialFactories];
    const fallback = buildFallbackFactoryFromSettings(settings, defaultContractInfo);
    if (fallback && !list.some((f) => f.name.toLowerCase() === fallback.name.toLowerCase())) {
      list.push(fallback);
    }
    return list;
  });
  const defaultFactory = getDefaultFactory(factoryList);
  const defaultFullAddr = defaultFactory ? formatFactoryFullAddress(defaultFactory) : '';

  const [selectedFactoryId, setSelectedFactoryId] = useState<string>(defaultFactory?.id || '');
  const [factoryHint, setFactoryHint] = useState<string | null>(
    defaultFactory ? `បានទាញទិន្នន័យរោងចក្រគោល "${defaultFactory.name}" ដោយស្វ័យប្រវត្តិ` : null
  );
  const [factoryLockedManually, setFactoryLockedManually] = useState(false);

  // Create form state
  const todayStr = new Date().toISOString().split('T')[0];
  const nextMonthDate = new Date();
  nextMonthDate.setDate(nextMonthDate.getDate() + 29);
  const defaultEndStr = nextMonthDate.toISOString().split('T')[0];

  const [companyName, setCompanyName] = useState(
    defaultFactory?.name || settings?.companyName || 'ក្រុមហ៊ុន / សហគ្រាស'
  );
  const [letterNo, setLetterNo] = useState('');
  const [companyAddress, setCompanyAddress] = useState(
    defaultFullAddr || settings?.companyAddress || defaultContractInfo?.companyAddress || ''
  );
  const [enterpriseRegNo, setEnterpriseRegNo] = useState(
    defaultFactory?.mlvtRegNo || settings?.mlvtRegNo || ''
  );
  const [enterpriseRegDate, setEnterpriseRegDate] = useState(
    defaultFactory?.mlvtRegDate || settings?.mlvtRegDate || ''
  );
  const [meetingMinutesDate, setMeetingMinutesDate] = useState('');

  const [recipientType, setRecipientType] = useState<'MINISTER' | 'PROVINCIAL_DEPT'>('MINISTER');
  const [provinceName, setProvinceName] = useState(
    defaultFactory?.province || 'រាជធានីភ្នំពេញ'
  );

  const [representativeId, setRepresentativeId] = useState('');
  const [representativeName, setRepresentativeName] = useState(
    defaultFactory?.employerNameKh || settings?.employerNameKh || defaultContractInfo?.representative || ''
  );
  const [representativeRole, setRepresentativeRole] = useState(
    defaultFactory?.representativeRole || settings?.representativeRole || defaultContractInfo?.representativeRole || 'នាយកក្រុមហ៊ុន / តំណាងនិយោជក'
  );

  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState(defaultEndStr);
  const [reasonCategory, setReasonCategory] = useState('ECONOMIC');
  const [reasonText, setReasonText] = useState(MLVT_REASON_PRESETS[0].text);
  const [customDuration, setCustomDuration] = useState('');

  const [signLocation, setSignLocation] = useState(defaultFactory?.issueLocation || 'រាជធានីភ្នំពេញ');
  const [signDate, setSignDate] = useState(todayStr);
  const [signatoryTitle, setSignatoryTitle] = useState(
    defaultFactory?.representativeRole || 'នាយកក្រុមហ៊ុន / តំណាងនិយោជក'
  );
  const [signatoryName, setSignatoryName] = useState(
    defaultFactory?.employerNameKh || defaultContractInfo?.representative || ''
  );
  const [unionRepName, setUnionRepName] = useState('');
  const [preparerName, setPreparerName] = useState('');
  const [page2Orientation, setPage2Orientation] = useState<'landscape' | 'portrait'>('landscape');

  const [selectedRows, setSelectedRows] = useState<SuspensionEmployeeRow[]>([]);

  const applyFactoryProfile = (f: FactoryProfileItem, hint?: string, isManual = true) => {
    setSelectedFactoryId(f.id);
    if (isManual) setFactoryLockedManually(true);
    setCompanyName(f.name || '');
    const fullAddr = formatFactoryFullAddress(f);
    if (fullAddr) setCompanyAddress(fullAddr);
    if (f.mlvtRegNo) setEnterpriseRegNo(f.mlvtRegNo);
    if (f.mlvtRegDate) setEnterpriseRegDate(f.mlvtRegDate);
    if (f.employerNameKh) {
      setRepresentativeName(f.employerNameKh);
      setSignatoryName(f.employerNameKh);
    }
    if (f.representativeRole) {
      setRepresentativeRole(f.representativeRole);
      setSignatoryTitle(f.representativeRole);
    }
    if (f.province) setProvinceName(f.province);
    if (f.issueLocation) setSignLocation(f.issueLocation);
    setFactoryHint(
      hint || `បាន Auto-Fill ព័ត៌មានរោងចក្រ "${f.name}"${f.mlvtRegNo ? ` (MLVT: ${f.mlvtRegNo})` : ''}`
    );
  };

  const handleRowsChange = (nextRows: SuspensionEmployeeRow[]) => {
    setSelectedRows(nextRows);
    if (!factoryLockedManually && nextRows.length > 0) {
      const depts = nextRows.map((r) => {
        const src = employees.find((e) => e.id === r.employeeDbId);
        return [src?.department, src?.line].filter(Boolean).join(' ');
      });
      const matched = matchFactoryByDepartment(factoryList, depts);
      if (matched && matched.id !== selectedFactoryId) {
        applyFactoryProfile(matched, `រកឃើញអូតូតាមផ្នែកបុគ្គលិក៖ "${matched.name}"`, false);
      }
    }
  };

  const handleSaveCurrentFactory = async () => {
    if (!companyName.trim()) {
      Swal.fire({ icon: 'warning', title: 'សូមបញ្ចូលឈ្មោះរោងចក្រជាមុនសិន' });
      return;
    }
    const res = await fetch('/api/factories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: companyName.trim(),
        fullAddress: companyAddress,
        mlvtRegNo: enterpriseRegNo,
        mlvtRegDate: enterpriseRegDate,
        employerNameKh: representativeName,
        representativeRole,
        province: provinceName,
        issueLocation: signLocation,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      Swal.fire({ icon: 'error', title: 'បរាជ័យ', text: data.error });
      return;
    }
    const saved: FactoryProfileItem = data.factory;
    setFactoryList((prev) => {
      const rest = prev.filter((p) => p.id !== 'settings-default' && p.id !== saved.id && p.name !== saved.name);
      return [saved, ...rest];
    });
    setSelectedFactoryId(saved.id);
    setFactoryHint(`បានចងចាំរោងចក្រ "${saved.name}" សម្រាប់ Auto-Fill ថ្ងៃក្រោយ!`);
  };

  const durationCalc = useMemo(() => calculateSuspensionDuration(startDate, endDate), [startDate, endDate]);
  const effectiveDuration = customDuration.trim() || durationCalc.labelKh;
  const counts = useMemo(() => computeWorkerCounts(selectedRows), [selectedRows]);

  const handleDatesChange = (newStart: string, newEnd: string) => {
    setStartDate(newStart);
    setEndDate(newEnd);
    const calc = calculateSuspensionDuration(newStart, newEnd);
    if (!customDuration.trim()) {
      setSelectedRows((prev) =>
        prev.map((row) => ({ ...row, duration: calc.labelKh }))
      );
    }
  };

  const filteredList = useMemo(() => {
    return suspensions.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          item.refNo.toLowerCase().includes(q) ||
          (item.letterNo || '').toLowerCase().includes(q) ||
          item.companyName.toLowerCase().includes(q) ||
          (item.representativeName || '').toLowerCase().includes(q) ||
          item.reasonText.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [suspensions, statusFilter, search]);

  const stats = useMemo(() => {
    const totalDocs = suspensions.length;
    const approved = suspensions.filter((s) => s.status === 'APPROVED').length;
    const submitted = suspensions.filter((s) => s.status === 'SUBMITTED').length;
    const totalAffected = suspensions.reduce((acc, s) => acc + (s.totalWorkers || 0), 0);
    return { totalDocs, approved, submitted, totalAffected };
  }, [suspensions]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const payload = {
        companyName,
        letterNo,
        companyAddress,
        enterpriseRegNo,
        enterpriseRegDate,
        meetingMinutesDate,
        recipientType,
        recipientTitle:
          recipientType === 'PROVINCIAL_DEPT'
            ? `លោកប្រធានមន្ទីរការងារ និងបណ្តុះបណ្តាលវិជ្ជាជីវៈ រាជធានី/ខេត្ត ${provinceName}`
            : 'ឯកឧត្តមរដ្ឋមន្ត្រីក្រសួងការងារ និងបណ្តុះបណ្តាលវិជ្ជាជីវៈ',
        provinceName,
        representativeId: representativeId || null,
        representativeName,
        representativeRole,
        reasonCategory,
        reasonText,
        startDate,
        endDate,
        durationLabel: effectiveDuration,
        attachments: DEFAULT_SUSPENSION_ATTACHMENTS,
        signLocation,
        signDate,
        signatoryTitle,
        signatoryName: signatoryName || representativeName,
        unionRepName,
        preparerName,
        employees: selectedRows.map((r) => ({
          ...r,
          duration: r.duration || effectiveDuration,
        })),
        page2Orientation,
        rowsPerPage: 10,
      };

      const res = await fetch('/api/suspensions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'បរាជ័យក្នុងការបង្កើតសំណើ');

      setIsModalOpen(false);
      router.push(`/dashboard/suspensions/${data.suspension.id}`);
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'មានបញ្ហា (Error)',
        text: err.message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string, refNo: string) => {
    const confirm = await Swal.fire({
      icon: 'warning',
      title: `លុបសំណើព្យួរការងារ ${refNo}?`,
      text: 'ទិន្នន័យនេះនឹងត្រូវលុបចេញពីប្រព័ន្ធជាអចិន្ត្រៃយ៍!',
      showCancelButton: true,
      confirmButtonText: 'លុបចោល (Delete)',
      cancelButtonText: 'បោះបង់',
      confirmButtonColor: '#ef4444',
    });
    if (!confirm.isConfirmed) return;

    const res = await fetch(`/api/suspensions/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setSuspensions((prev) => prev.filter((s) => s.id !== id));
    }
  };

  const handleStatusChange = async (id: string, nextStatus: string) => {
    const res = await fetch(`/api/suspensions/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      setSuspensions((prev) =>
        prev.map((s) => (s.id === id ? { ...s, status: nextStatus } : s))
      );
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Header Banner */}
      <div
        className="card"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
          padding: '20px 24px',
          background: 'linear-gradient(135deg, rgba(255,255,255,0.96), rgba(239,246,255,0.92))',
          border: '1px solid #bfdbfe',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h1 style={{ fontSize: '1.35rem', fontWeight: 800, margin: 0, color: '#0f172a' }} className="kh-text">
              📄 ទម្រង់ស្នើសុំព្យួរកិច្ចសន្យាការងារ (អនុលោមតាមក្រសួងការងារ)
            </h1>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                backgroundColor: '#dbeafe',
                color: '#1d4ed8',
                padding: '3px 10px',
                borderRadius: '20px',
              }}
            >
              មាត្រា ៧១ ច្បាប់ស្តីពីការងារ
            </span>
          </div>
          <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: '#475569' }} className="kh-text">
            Auto-Tick តាមឈ្មោះកម្មករនិយោជិត • បំពេញទិន្នន័យតារាងអូតូ • កែប្រែផ្ទាល់ (Live Edit) & Export Word / PDF / Excel / Fit-Page Print
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="btn-primary kh-text"
          style={{ padding: '10px 18px', fontSize: '0.9rem' }}
        >
          <span>➕</span>
          <span>បង្កើតសំណើព្យួរការងារថ្មី</span>
        </button>
      </div>

      {/* KPI Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '14px' }}>
        <div className="card" style={{ padding: '16px 20px' }}>
          <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>សំណើសរុប (Total Forms)</div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>
            {toKhmerDigits(stats.totalDocs)}
          </div>
        </div>
        <div className="card" style={{ padding: '16px 20px' }}>
          <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>បានដាក់ស្នើក្រសួង (Submitted)</div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#2563eb', marginTop: '4px' }}>
            {toKhmerDigits(stats.submitted)}
          </div>
        </div>
        <div className="card" style={{ padding: '16px 20px' }}>
          <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>ក្រសួងអនុម័ត (Approved)</div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#16a34a', marginTop: '4px' }}>
            {toKhmerDigits(stats.approved)}
          </div>
        </div>
        <div className="card" style={{ padding: '16px 20px' }}>
          <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>កម្មករនិយោជិតព្យួរសរុប</div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#7c3aed', marginTop: '4px' }}>
            {toKhmerDigits(stats.totalAffected)} នាក់
          </div>
        </div>
      </div>

      {/* Filter & Table */}
      <div className="card" style={{ padding: '18px 20px' }}>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '14px', alignItems: 'center' }}>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="🔍 ស្វែងរកតាមលេខសំណើ, ឈ្មោះក្រុមហ៊ុន, តំណាង, ឬមូលហេតុ..."
            style={{
              flex: '1 1 280px',
              padding: '9px 14px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '0.88rem',
            }}
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              padding: '9px 12px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '0.88rem',
            }}
          >
            <option value="ALL">ស្ថានភាពទាំងអស់ (All Status)</option>
            {Object.entries(SUSPENSION_STATUS_MAP).map(([k, v]) => (
              <option key={k} value={k}>
                {v.labelKh} ({v.labelEn})
              </option>
            ))}
          </select>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>លេខឯកសារ / Ref No</th>
                <th>រោងចក្រ / ក្រុមហ៊ុន</th>
                <th>រយៈពេលព្យួរ</th>
                <th>ចំនួនកម្មករ</th>
                <th>មូលហេតុព្យួរការងារ</th>
                <th>ស្ថានភាព</th>
                <th style={{ textAlign: 'center' }}>សកម្មភាព (View / Edit / Export)</th>
              </tr>
            </thead>
            <tbody>
              {filteredList.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                    មិនទាន់មានទម្រង់ស្នើសុំព្យួរការងារនៅឡើយទេ។ សូមចុច &quot;➕ បង្កើតសំណើព្យួរការងារថ្មី&quot; ដើម្បីចាប់ផ្តើម!
                  </td>
                </tr>
              ) : (
                filteredList.map((item) => {
                  const st = SUSPENSION_STATUS_MAP[item.status] || SUSPENSION_STATUS_MAP.DRAFT;
                  const sDate = new Date(item.startDate).toLocaleDateString('en-GB');
                  const eDate = new Date(item.endDate).toLocaleDateString('en-GB');
                  return (
                    <tr key={item.id}>
                      <td>
                        <div style={{ fontWeight: 700, color: '#1e3a8a' }}>{item.letterNo || item.refNo}</div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>{item.refNo}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{item.companyName}</div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>
                          តំណាង៖ {item.representativeName || '---'}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>
                          {sDate} → {eDate}
                        </div>
                        <div style={{ fontSize: '11px', color: '#0369a1' }}>{item.durationLabel}</div>
                      </td>
                      <td>
                        <span
                          style={{
                            fontWeight: 800,
                            color: '#1e40af',
                            backgroundColor: '#eff6ff',
                            padding: '3px 8px',
                            borderRadius: '8px',
                            fontSize: '12px',
                          }}
                        >
                          {toKhmerDigits(item.totalWorkers)} នាក់ (ស្រី {toKhmerDigits(item.femaleWorkers)})
                        </span>
                      </td>
                      <td style={{ maxWidth: '240px' }}>
                        <div
                          style={{
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            fontSize: '12px',
                          }}
                          title={item.reasonText}
                        >
                          {item.reasonText}
                        </div>
                      </td>
                      <td>
                        <select
                          value={item.status}
                          onChange={(e) => handleStatusChange(item.id, e.target.value)}
                          style={{
                            backgroundColor: st.bg,
                            color: st.color,
                            fontWeight: 700,
                            fontSize: '11.5px',
                            padding: '4px 8px',
                            borderRadius: '8px',
                            border: 'none',
                            cursor: 'pointer',
                          }}
                        >
                          {Object.entries(SUSPENSION_STATUS_MAP).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v.labelKh}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                          <Link
                            href={`/dashboard/suspensions/${item.id}`}
                            style={{
                              padding: '5px 12px',
                              backgroundColor: '#2563eb',
                              color: '#ffffff',
                              borderRadius: '6px',
                              fontSize: '12px',
                              fontWeight: 700,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            <span>📝</span>
                            <span>បើកទម្រង់ / Edit & Export</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id, item.refNo)}
                            style={{
                              padding: '5px 9px',
                              backgroundColor: '#fef2f2',
                              color: '#dc2626',
                              border: '1px solid #fecaca',
                              borderRadius: '6px',
                              fontSize: '12px',
                            }}
                            title="លុប"
                          >
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE NEW SUSPENSION MODAL */}
      {isModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1500,
            padding: '16px',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              maxWidth: '1040px',
              width: '100%',
              maxHeight: '92vh',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.35)',
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '16px 24px',
                backgroundColor: '#f8fafc',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }} className="kh-text">
                  ➕ បង្កើតសំណើសុំព្យួរកិច្ចសន្យាការងារ (ទម្រង់ក្រសួងការងារ)
                </h2>
                <p style={{ margin: '2px 0 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                  Auto-Tick កម្មករតាមឈ្មោះ • បំពេញព័ត៌មានអូតូ • អាច Edit ផ្ទាល់ និង Export ជា Word / PDF / Print Fit Page បានពេញលេញ
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'transparent', fontSize: '20px', color: '#64748b', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={handleCreate}
              style={{ overflowY: 'auto', padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}
            >
              {/* Factory Auto-Fill Selector */}
              <FactoryQuickSelector
                factories={factoryList}
                selectedFactoryId={selectedFactoryId}
                autoMatchedHint={factoryHint}
                onSelectFactory={(f) => applyFactoryProfile(f)}
                onSaveCurrentAsFactory={handleSaveCurrentFactory}
              />

              {/* 1. Company & Ministry Recipient */}
              <div style={{ backgroundColor: '#f8fafc', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '13px', fontWeight: 800, color: '#1e293b', marginBottom: '10px' }}>
                  🏢 ១. ព័ត៌មានក្រុមហ៊ុន / រោងចក្រ និងស្ថាប័នទទួល (ក្រសួង/មន្ទីរការងារ)
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px', marginBottom: '10px' }}>
                  <div>
                    <label style={{ fontSize: '11.5px', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '3px' }}>
                      ឈ្មោះក្រុមហ៊ុន / សហគ្រាស *
                    </label>
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      required
                      style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '11.5px', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '3px' }}>
                      លេខលិខិតរដ្ឋបាល (លេខ៖ ...)
                    </label>
                    <input
                      type="text"
                      placeholder="បំពេញលេខលិខិត ឬទុកទំនេរដើម្បីបង្កើតអូតូ"
                      value={letterNo}
                      onChange={(e) => setLetterNo(e.target.value)}
                      style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '11.5px', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '3px' }}>
                      គោរពជូន (Recipient)
                    </label>
                    <select
                      value={recipientType}
                      onChange={(e) => setRecipientType(e.target.value as 'MINISTER' | 'PROVINCIAL_DEPT')}
                      style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}
                    >
                      <option value="MINISTER">ឯកឧត្តមរដ្ឋមន្ត្រីក្រសួងការងារ និងបណ្តុះបណ្តាលវិជ្ជាជីវៈ</option>
                      <option value="PROVINCIAL_DEPT">លោកប្រធានមន្ទីរការងារ និងបណ្តុះបណ្តាលវិជ្ជាជីវៈ រាជធានី/ខេត្ត</option>
                    </select>
                  </div>
                  {recipientType === 'PROVINCIAL_DEPT' && (
                    <div>
                      <label style={{ fontSize: '11.5px', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '3px' }}>
                        ឈ្មោះរាជធានី/ខេត្ត
                      </label>
                      <input
                        type="text"
                        value={provinceName}
                        onChange={(e) => setProvinceName(e.target.value)}
                        style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}
                      />
                    </div>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px', marginBottom: '10px' }}>
                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={{ fontSize: '11.5px', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '3px' }}>
                      អាសយដ្ឋានរោងចក្រ / សហគ្រាស
                    </label>
                    <input
                      type="text"
                      placeholder="ភូមិ..., សង្កាត់/ឃុំ..., ខណ្ឌ/ស្រុក..., រាជធានី/ខេត្ត..."
                      value={companyAddress}
                      onChange={(e) => setCompanyAddress(e.target.value)}
                      style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '11.5px', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '3px' }}>
                      លេខចុះបញ្ជីការសហគ្រាស
                    </label>
                    <input
                      type="text"
                      placeholder="ឧ. ០១២៣/២០២៤ ក.ប/អ.ធ.ក"
                      value={enterpriseRegNo}
                      onChange={(e) => setEnterpriseRegNo(e.target.value)}
                      style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '11.5px', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '3px' }}>
                      ថ្ងៃខែឆ្នាំចុះបញ្ជីការសហគ្រាស
                    </label>
                    <input
                      type="text"
                      placeholder="ឧ. ១៥ ខែ មករា ឆ្នាំ ២០២២"
                      value={enterpriseRegDate}
                      onChange={(e) => setEnterpriseRegDate(e.target.value)}
                      style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '11.5px', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '3px' }}>
                      ថ្ងៃខែឆ្នាំកំណត់ហេតុប្រជុំជាមួយកម្មករ/សហជីព
                    </label>
                    <input
                      type="text"
                      placeholder="ឧ. ០១ ខែ ធ្នូ ឆ្នាំ ២០២៦"
                      value={meetingMinutesDate}
                      onChange={(e) => setMeetingMinutesDate(e.target.value)}
                      style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '11.5px', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '3px' }}>
                      ⚡ ជ្រើសអ្នកតំណាងក្រុមហ៊ុន (Auto-fill តាមឈ្មោះ)
                    </label>
                    <PersonAutoFillSelect
                      employees={employees}
                      valueName={representativeName}
                      onSelectPerson={(emp) => {
                        setRepresentativeId(emp.id);
                        const name = getEmployeeDisplayNameKh(emp);
                        setRepresentativeName(name);
                        setRepresentativeRole(emp.position || 'តំណាងនិយោជក');
                        if (!signatoryName) setSignatoryName(name);
                      }}
                      placeholder="🔍 វាយឈ្មោះតំណាង ដើម្បី Auto-fill ឈ្មោះ & តួនាទី..."
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '8px' }}>
                  <div>
                    <label style={{ fontSize: '11.5px', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '3px' }}>
                      ឈ្មោះអ្នកតំណាងក្រុមហ៊ុន (ខ្ញុំបាទ/នាងខ្ញុំឈ្មោះ...)
                    </label>
                    <input
                      type="text"
                      value={representativeName}
                      onChange={(e) => setRepresentativeName(e.target.value)}
                      placeholder="ឈ្មោះតំណាងក្រុមហ៊ុន..."
                      style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '11.5px', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '3px' }}>
                      តួនាទីអ្នកតំណាង
                    </label>
                    <input
                      type="text"
                      value={representativeRole}
                      onChange={(e) => setRepresentativeRole(e.target.value)}
                      placeholder="នាយករដ្ឋបាល / នាយកក្រុមហ៊ុន..."
                      style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}
                    />
                  </div>
                </div>
              </div>

              {/* 2. Period & Reason */}
              <div style={{ backgroundColor: '#f8fafc', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '6px' }}>
                  <div style={{ fontSize: '13px', fontWeight: 800, color: '#1e293b' }}>
                    📅 ២. រយៈពេលព្យួរការងារ (មិនលើសពី ២ ខែ) និងមូលហេតុជាក់លាក់
                  </div>
                  {durationCalc.exceedsTwoMonths && (
                    <span style={{ backgroundColor: '#fef2f2', color: '#dc2626', fontSize: '11.5px', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', border: '1px solid #fecaca' }}>
                      ⚠️ ការព្រមានមាត្រា ៧១៖ រយៈពេលលើសពី ២ ខែ ({toKhmerDigits(durationCalc.days)} ថ្ងៃ)!
                    </span>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px', marginBottom: '10px' }}>
                  <div>
                    <label style={{ fontSize: '11.5px', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '3px' }}>
                      ចាប់ពីថ្ងៃទី *
                    </label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => handleDatesChange(e.target.value, endDate)}
                      required
                      style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '11.5px', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '3px' }}>
                      រហូតដល់ថ្ងៃទី *
                    </label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => handleDatesChange(startDate, e.target.value)}
                      required
                      style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '11.5px', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '3px' }}>
                      រយៈពេលសរុប (Auto ឬកែតាមចិត្ត)
                    </label>
                    <input
                      type="text"
                      value={customDuration}
                      onChange={(e) => setCustomDuration(e.target.value)}
                      placeholder={durationCalc.labelKh}
                      style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '8px' }}>
                  {MLVT_REASON_PRESETS.map((preset) => (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => {
                        setReasonCategory(preset.key);
                        setReasonText(preset.text);
                      }}
                      style={{
                        padding: '4px 10px',
                        borderRadius: '6px',
                        fontSize: '11.5px',
                        fontWeight: 600,
                        border: reasonCategory === preset.key ? '1px solid #2563eb' : '1px solid #cbd5e1',
                        backgroundColor: reasonCategory === preset.key ? '#dbeafe' : '#ffffff',
                        color: reasonCategory === preset.key ? '#1e40af' : '#475569',
                        cursor: 'pointer',
                      }}
                    >
                      {preset.labelKh}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={2}
                  value={reasonText}
                  onChange={(e) => setReasonText(e.target.value)}
                  required
                  placeholder="បញ្ជាក់មូលហេតុជាក់លាក់..."
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px', fontFamily: 'inherit' }}
                />
              </div>

              {/* 3. Auto-Tick & Auto-Fill Worker Picker */}
              <SuspensionEmployeePicker
                employees={employees}
                selectedRows={selectedRows}
                onChangeRows={handleRowsChange}
                defaultDuration={effectiveDuration}
              />

              {/* Selected Summary Strip */}
              {selectedRows.length > 0 && (
                <div
                  style={{
                    backgroundColor: '#eff6ff',
                    border: '1px solid #93c5fd',
                    borderRadius: '8px',
                    padding: '10px 14px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '8px',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    color: '#1e3a8a',
                  }}
                >
                  <span>
                    📊 សរុប Auto-Fill ចូលទម្រង់៖ កម្មករនិយោជិតសរុប {toKhmerDigits(counts.totalWorkers)} នាក់ (ស្រី {toKhmerDigits(counts.femaleWorkers)} នាក់ / ប្រុស {toKhmerDigits(counts.maleWorkers)} នាក់)
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedRows([])}
                    style={{
                      padding: '3px 10px',
                      backgroundColor: '#ffffff',
                      color: '#dc2626',
                      border: '1px solid #fecaca',
                      borderRadius: '6px',
                      fontSize: '11.5px',
                      fontWeight: 700,
                    }}
                  >
                    សម្អាតបញ្ជី
                  </button>
                </div>
              )}

              {/* 4. Signatures & Page Setup */}
              <div style={{ backgroundColor: '#f8fafc', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '13px', fontWeight: 800, color: '#1e293b', marginBottom: '10px' }}>
                  ✍️ ៤. ហត្ថលេខា កាលបរិច្ឆេទ និងការកំណត់ទំព័រ (Fit Page Setup)
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '11.5px', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '3px' }}>
                      ធ្វើនៅ (ទីកន្លែង)
                    </label>
                    <input
                      type="text"
                      value={signLocation}
                      onChange={(e) => setSignLocation(e.target.value)}
                      style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '11.5px', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '3px' }}>
                      ថ្ងៃខែឆ្នាំចុះហត្ថលេខា
                    </label>
                    <input
                      type="date"
                      value={signDate}
                      onChange={(e) => setSignDate(e.target.value)}
                      style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '11.5px', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '3px' }}>
                      អ្នករៀបចំបញ្ជី (Auto-fill តាមឈ្មោះ)
                    </label>
                    <PersonAutoFillSelect
                      employees={employees}
                      valueName={preparerName}
                      onSelectPerson={(emp) => setPreparerName(getEmployeeDisplayNameKh(emp))}
                      placeholder="🔍 ជ្រើសអ្នករៀបចំបញ្ជី (HR/Admin)..."
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '11.5px', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '3px' }}>
                      តំណាងកម្មករ / សហជីព
                    </label>
                    <input
                      type="text"
                      value={unionRepName}
                      onChange={(e) => setUnionRepName(e.target.value)}
                      placeholder="ឈ្មោះតំណាងកម្មករ/សហជីព..."
                      style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '11.5px', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '3px' }}>
                      តួនាទីអ្នកចុះហត្ថលេខា
                    </label>
                    <input
                      type="text"
                      value={signatoryTitle}
                      onChange={(e) => setSignatoryTitle(e.target.value)}
                      style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '11.5px', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '3px' }}>
                      នាយកក្រុមហ៊ុន / តំណាងនិយោជក
                    </label>
                    <input
                      type="text"
                      value={signatoryName}
                      onChange={(e) => setSignatoryName(e.target.value)}
                      placeholder="ឈ្មោះនាយក..."
                      style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '11.5px', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '3px' }}>
                      ទម្រង់ទំព័រតារាងឈ្មោះ (Page 2 Setup)
                    </label>
                    <select
                      value={page2Orientation}
                      onChange={(e) => setPage2Orientation(e.target.value as 'landscape' | 'portrait')}
                      style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}
                    >
                      <option value="landscape">A4 Landscape (ផ្តេក - សមស្របបំផុត ១១ ជួរឈរ)</option>
                      <option value="portrait">A4 Portrait (បញ្ឈរ Fit-to-Page)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '8px', borderTop: '1px solid #e2e8f0' }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  style={{
                    padding: '9px 18px',
                    backgroundColor: '#f1f5f9',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                    fontWeight: 600,
                    fontSize: '13px',
                  }}
                >
                  បោះបង់
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-primary"
                  style={{ padding: '9px 22px', fontSize: '13.5px' }}
                >
                  {isSubmitting ? 'កំពុងបង្កើត...' : '✓ បង្កើត & បើកទម្រង់ក្រសួងការងារ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
