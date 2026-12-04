'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Swal from 'sweetalert2';
import {
  WorkbookEmployeeSource,
  WorkbookWorkerForm,
  employeeToWorkbookWorker,
  parseAddressParts,
} from '@/lib/workbookCertUtils';
import { getEmployeeDisplayNameKh, normalizeGenderKh, toKhmerDigits } from '@/lib/suspensionUtils';
import { PersonAutoFillSelect } from '@/components/SuspensionEmployeePicker';
import { WorkbookEmployeePicker } from '@/components/WorkbookEmployeePicker';
import { FactoryQuickSelector } from '@/components/FactoryProfileManager';
import {
  FactoryProfileItem,
  buildFallbackFactoryFromSettings,
  getDefaultFactory,
  matchFactoryByDepartment,
} from '@/lib/factoryProfiles';

export default function WorkbookListClient({
  initialCertificates,
  employees,
  settings,
  defaultContractInfo,
  suspensions = [],
  factories: initialFactories = [],
}: {
  initialCertificates: any[];
  employees: WorkbookEmployeeSource[];
  settings?: any;
  defaultContractInfo?: {
    companyAddress?: string | null;
    representative?: string | null;
    representativeRole?: string | null;
  } | null;
  suspensions?: Array<{
    id: string;
    refNo: string;
    letterNo?: string | null;
    totalWorkers: number;
    employeesJson: string;
  }>;
  factories?: FactoryProfileItem[];
}) {
  const router = useRouter();
  const [certificates, setCertificates] = useState(initialCertificates);
  const [search, setSearch] = useState('');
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

  const latestCert = initialCertificates[0];
  const defaultFactory = getDefaultFactory(factoryList);
  const parsedContractAddr = parseAddressParts(
    settings?.companyAddress || defaultContractInfo?.companyAddress
  );

  const [selectedFactoryId, setSelectedFactoryId] = useState<string>(defaultFactory?.id || '');
  const [autoMatchedHint, setAutoMatchedHint] = useState<string | null>(
    defaultFactory ? `បានទាញទិន្នន័យរោងចក្រគោល "${defaultFactory.name}" ដោយស្វ័យប្រវត្តិ` : null
  );
  const [factoryLockedManually, setFactoryLockedManually] = useState(false);

  const [employerNameKh, setEmployerNameKh] = useState<string>(
    defaultFactory?.employerNameKh || latestCert?.employerNameKh || defaultContractInfo?.representative || ''
  );
  const [employerNameEn, setEmployerNameEn] = useState<string>(
    defaultFactory?.employerNameEn || latestCert?.employerNameEn || ''
  );
  const [employerGender, setEmployerGender] = useState<'MALE' | 'FEMALE'>(
    (defaultFactory?.employerGender || latestCert?.employerGender) === 'FEMALE' ? 'FEMALE' : 'MALE'
  );
  const [employerNationality, setEmployerNationality] = useState<string>(
    defaultFactory?.employerNationality || latestCert?.employerNationality || 'ខ្មែរ'
  );
  const [enterpriseName, setEnterpriseName] = useState<string>(
    defaultFactory?.name || latestCert?.enterpriseName || settings?.companyName || ''
  );
  const [enterpriseNature, setEnterpriseNature] = useState<string>(
    defaultFactory?.enterpriseNature || latestCert?.enterpriseNature || 'ផលិតសម្លៀកបំពាក់'
  );
  const [tinNo, setTinNo] = useState<string>(
    defaultFactory?.tinNo || settings?.tinNo || latestCert?.tinNo || ''
  );
  const [registrationNo, setRegistrationNo] = useState<string>(
    defaultFactory?.registrationNo || settings?.registrationNo || latestCert?.registrationNo || ''
  );
  const [empHouseNo, setEmpHouseNo] = useState<string>(
    defaultFactory?.houseNo || latestCert?.empHouseNo || parsedContractAddr.houseNo || ''
  );
  const [empStreet, setEmpStreet] = useState<string>(
    defaultFactory?.street || latestCert?.empStreet || parsedContractAddr.street || ''
  );
  const [empBlock, setEmpBlock] = useState<string>(
    defaultFactory?.block || latestCert?.empBlock || parsedContractAddr.block || ''
  );
  const [empVillage, setEmpVillage] = useState<string>(
    defaultFactory?.village || latestCert?.empVillage || parsedContractAddr.village || ''
  );
  const [empCommune, setEmpCommune] = useState<string>(
    defaultFactory?.commune || latestCert?.empCommune || parsedContractAddr.commune || ''
  );
  const [empDistrict, setEmpDistrict] = useState<string>(
    defaultFactory?.district || latestCert?.empDistrict || parsedContractAddr.district || ''
  );
  const [empProvince, setEmpProvince] = useState<string>(
    defaultFactory?.province || latestCert?.empProvince || parsedContractAddr.province || 'ភ្នំពេញ'
  );
  const [empPhone, setEmpPhone] = useState<string>(
    defaultFactory?.phone || latestCert?.empPhone || settings?.contactPhone || ''
  );
  const [issueLocation, setIssueLocation] = useState<string>(
    defaultFactory?.issueLocation || latestCert?.issueLocation || 'រាជធានីភ្នំពេញ'
  );
  const [issueDate, setIssueDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [selectedWorkers, setSelectedWorkers] = useState<WorkbookWorkerForm[]>([]);

  const applyFactoryProfile = (f: FactoryProfileItem, hint?: string, isManual = true) => {
    setSelectedFactoryId(f.id);
    if (isManual) setFactoryLockedManually(true);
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
    setAutoMatchedHint(
      hint || `បាន Auto-Fill ព័ត៌មានរោងចក្រ "${f.name}" (TIN: ${f.tinNo || '-'} | Reg: ${f.registrationNo || '-'})`
    );
  };

  const handleWorkersChange = (nextWorkers: WorkbookWorkerForm[]) => {
    setSelectedWorkers(nextWorkers);
    if (!factoryLockedManually && nextWorkers.length > 0) {
      const depts = nextWorkers.map((w) => {
        const src = employees.find((e) => e.id === w.employeeDbId);
        return [src?.department, src?.line].filter(Boolean).join(' ');
      });
      const matched = matchFactoryByDepartment(factoryList, depts);
      if (matched && matched.id !== selectedFactoryId) {
        applyFactoryProfile(
          matched,
          `រកឃើញអូតូតាមផ្នែកបុគ្គលិក៖ "${matched.name}" (TIN: ${matched.tinNo || '-'})`,
          false
        );
      }
    }
  };

  const handleSaveCurrentAsFactory = async () => {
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
      const filtered = prev.filter((p) => p.id !== 'settings-default' && p.id !== saved.id && p.name !== saved.name);
      return [saved, ...filtered];
    });
    setSelectedFactoryId(saved.id);
    setAutoMatchedHint(`បានរក្សាទុក "${saved.name}" ទុកសម្រាប់ Auto-Fill ដោយស្វ័យប្រវត្តិ!`);
  };

  const filteredCerts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return certificates;
    return certificates.filter(
      (c) =>
        (c.refNo || '').toLowerCase().includes(q) ||
        (c.enterpriseName || '').toLowerCase().includes(q) ||
        (c.employerNameKh || '').toLowerCase().includes(q) ||
        (c.workersJson || '').toLowerCase().includes(q)
    );
  }, [certificates, search]);

  const handleImportFromSuspension = (suspId: string) => {
    const found = suspensions.find((s) => s.id === suspId);
    if (!found) return;
    try {
      const parsed = JSON.parse(found.employeesJson);
      if (!Array.isArray(parsed)) return;
      const existingIds = new Set(selectedWorkers.map((w) => w.employeeDbId).filter(Boolean));
      const added: WorkbookWorkerForm[] = [];
      for (const row of parsed) {
        if (row.employeeDbId && !existingIds.has(row.employeeDbId)) {
          const emp = employees.find((e) => e.id === row.employeeDbId);
          if (emp) {
            added.push(employeeToWorkbookWorker(emp));
            existingIds.add(emp.id);
          }
        }
      }
      if (added.length > 0) {
        handleWorkersChange([...selectedWorkers, ...added]);
      }
    } catch {
      // ignore invalid JSON
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedWorkers.length === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'សូមជ្រើសរើសកម្មករនិយោជិត',
        text: 'សូម Tick ឈ្មោះបុគ្គលិកយ៉ាងហោចណាស់ ១ នាក់ ដើម្បីបង្កើតវិញ្ញាបនបត្រមុខរបរ!',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/workbooks', {
        method: 'POST',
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
          workers: selectedWorkers,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'បរាជ័យក្នុងការបង្កើត');
      setIsModalOpen(false);
      router.push(`/dashboard/workbooks/${data.certificate.id}`);
    } catch (err: any) {
      Swal.fire({ icon: 'error', title: 'Error', text: err.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string, refNo: string) => {
    const ok = await Swal.fire({
      icon: 'warning',
      title: `លុបឯកសារ ${refNo}?`,
      showCancelButton: true,
      confirmButtonText: 'លុបចោល',
      cancelButtonText: 'បោះបង់',
      confirmButtonColor: '#ef4444',
    });
    if (!ok.isConfirmed) return;
    const res = await fetch(`/api/workbooks/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setCertificates((prev) => prev.filter((c) => c.id !== id));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div
        className="card"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
          padding: '20px 24px',
          background: 'linear-gradient(135deg, rgba(255,255,255,0.96), rgba(240,253,244,0.92))',
          border: '1px solid #bbf7d0',
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.3rem', fontWeight: 800, margin: 0, color: '#0f172a' }} className="kh-text">
            🪪 វិញ្ញាបនបត្រមុខរបរកម្មករនិយោជិតខ្មែរ (សម្រាប់ធ្វើសៀវភៅការងារ)
          </h1>
          <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: '#475569' }} className="kh-text">
            Cambodian Employment Certificate • Auto-Tick ភេទ/ស្ថានភាពគ្រួសារ/ទំនាក់ទំនងអាសន្ន & Auto-Fill តាមឈ្មោះ • Edit & Export Fit Page A4
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="btn-primary kh-text"
          style={{ padding: '10px 18px', fontSize: '0.9rem' }}
        >
          <span>➕</span>
          <span>បង្កើតវិញ្ញាបនបត្រមុខរបរថ្មី</span>
        </button>
      </div>

      <div className="card" style={{ padding: '18px 20px' }}>
        <div style={{ marginBottom: '12px' }}>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="🔍 ស្វែងរកតាមលេខឯកសារ, ឈ្មោះរោងចក្រ, ឬឈ្មោះបុគ្គលិក..."
            style={{ width: '100%', maxWidth: '460px', padding: '9px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
          />
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>លេខឯកសារ / Ref No</th>
                <th>រោងចក្រ / សហគ្រាស</th>
                <th>ម្ចាស់ / តំណាងសហគ្រាស</th>
                <th>ចំនួនបុគ្គលិក</th>
                <th>កាលបរិច្ឆេទចេញ</th>
                <th style={{ textAlign: 'center' }}>សកម្មភាព</th>
              </tr>
            </thead>
            <tbody>
              {filteredCerts.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '30px', color: '#64748b' }}>
                    មិនទាន់មានវិញ្ញាបនបត្រមុខរបរនៅឡើយទេ។ សូមចុច &quot;➕ បង្កើតវិញ្ញាបនបត្រមុខរបរថ្មី&quot;!
                  </td>
                </tr>
              ) : (
                filteredCerts.map((item) => (
                  <tr key={item.id}>
                    <td style={{ fontWeight: 700, color: '#1e3a8a' }}>{item.refNo}</td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{item.enterpriseName}</div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>
                        TIN: {item.tinNo || '---'} • Reg: {item.registrationNo || '---'}
                      </div>
                    </td>
                    <td>
                      <div>{item.employerNameKh || '---'}</div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>{item.employerNameEn}</div>
                    </td>
                    <td>
                      <span style={{ backgroundColor: '#dcfce7', color: '#15803d', fontWeight: 700, padding: '3px 9px', borderRadius: '10px', fontSize: '12px' }}>
                        {toKhmerDigits(item.totalWorkers)} នាក់
                      </span>
                    </td>
                    <td>{new Date(item.issueDate).toLocaleDateString('en-GB')}</td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'inline-flex', gap: '6px' }}>
                        <Link
                          href={`/dashboard/workbooks/${item.id}`}
                          style={{ padding: '5px 12px', backgroundColor: '#2563eb', color: '#ffffff', borderRadius: '6px', fontSize: '12px', fontWeight: 700 }}
                        >
                          📝 បើកទម្រង់ / Edit & Export
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id, item.refNo)}
                          style={{ padding: '5px 9px', backgroundColor: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '6px', fontSize: '12px' }}
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1500, padding: '16px' }}>
          <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', maxWidth: '1040px', width: '100%', maxHeight: '92vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 25px 50px rgba(0,0,0,0.3)' }}>
            <div style={{ padding: '16px 24px', backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }} className="kh-text">
                  ➕ បង្កើតវិញ្ញាបនបត្រមុខរបរកម្មករនិយោជិតខ្មែរ (សៀវភៅការងារ)
                </h2>
                <p style={{ margin: '2px 0 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                  Auto-fill ព័ត៌មានរោងចក្រ + Auto-Tick កម្មករតាមឈ្មោះ ឬទាញពីបញ្ជីសំណើព្យួរការងារ
                </p>
              </div>
              <button type="button" onClick={() => setIsModalOpen(false)} style={{ background: 'transparent', fontSize: '20px', color: '#64748b' }}>✕</button>
            </div>

            <form onSubmit={handleCreate} style={{ overflowY: 'auto', padding: '18px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Factory Auto-Fill Selector */}
              <FactoryQuickSelector
                factories={factoryList}
                selectedFactoryId={selectedFactoryId}
                autoMatchedHint={autoMatchedHint}
                onSelectFactory={(f) => applyFactoryProfile(f)}
                onSaveCurrentAsFactory={handleSaveCurrentAsFactory}
              />

              {/* 1. Employer / Enterprise Info */}
              <div style={{ backgroundColor: '#f8fafc', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '13px', fontWeight: 800, color: '#1e293b', marginBottom: '10px' }}>
                  🏭 ១. ព័ត៌មានម្ចាស់ ឬតំណាងរោងចក្រ / សហគ្រាស
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '8px', marginBottom: '8px' }}>
                  <div>
                    <label style={{ fontSize: '11.5px', fontWeight: 600, display: 'block', marginBottom: '3px' }}>
                      ⚡ Auto-Fill ឈ្មោះម្ចាស់/តំណាង៖
                    </label>
                    <PersonAutoFillSelect
                      employees={employees}
                      valueName={employerNameKh}
                      onSelectPerson={(emp) => {
                        setEmployerNameKh(getEmployeeDisplayNameKh(emp));
                        setEmployerNameEn(`${emp.firstNameEn || ''} ${emp.lastNameEn || ''}`.trim());
                        setEmployerGender(normalizeGenderKh(emp.gender) === 'ស្រី' ? 'FEMALE' : 'MALE');
                        setEmployerNationality(emp.nationality || 'ខ្មែរ');
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '11.5px', fontWeight: 600, display: 'block', marginBottom: '3px' }}>ឈ្មោះជាភាសាខ្មែរ</label>
                    <input type="text" value={employerNameKh} onChange={(e) => setEmployerNameKh(e.target.value)} style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '11.5px', fontWeight: 600, display: 'block', marginBottom: '3px' }}>Name in Latin</label>
                    <input type="text" value={employerNameEn} onChange={(e) => setEmployerNameEn(e.target.value)} style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '11.5px', fontWeight: 600, display: 'block', marginBottom: '3px' }}>ភេទ (Auto-Tick)</label>
                    <select value={employerGender} onChange={(e) => setEmployerGender(e.target.value as 'MALE' | 'FEMALE')} style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}>
                      <option value="MALE">ប្រុស / Male</option>
                      <option value="FEMALE">ស្រី / Female</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '8px', marginBottom: '8px' }}>
                  <div>
                    <label style={{ fontSize: '11.5px', fontWeight: 600, display: 'block', marginBottom: '3px' }}>សញ្ជាតិ / Nationality</label>
                    <input type="text" value={employerNationality} onChange={(e) => setEmployerNationality(e.target.value)} style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '11.5px', fontWeight: 600, display: 'block', marginBottom: '3px' }}>ឈ្មោះរោងចក្រ / សហគ្រាស *</label>
                    <input type="text" value={enterpriseName} onChange={(e) => setEnterpriseName(e.target.value)} required style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '11.5px', fontWeight: 600, display: 'block', marginBottom: '3px' }}>ប្រភេទសហគ្រាស / Nature</label>
                    <input type="text" value={enterpriseNature} onChange={(e) => setEnterpriseNature(e.target.value)} style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '11.5px', fontWeight: 600, display: 'block', marginBottom: '3px' }}>លេខអត្តសញ្ញាណកម្មសារពើពន្ធ (TIN)</label>
                    <input type="text" value={tinNo} onChange={(e) => setTinNo(e.target.value)} placeholder="ឧ. TIN-0088" style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '11.5px', fontWeight: 600, display: 'block', marginBottom: '3px' }}>លេខចុះបញ្ជីពាណិជ្ជកម្ម (MOC Reg)</label>
                    <input type="text" value={registrationNo} onChange={(e) => setRegistrationNo(e.target.value)} placeholder="ឧ. REG-0102" style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }} />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '8px' }}>
                  <div>
                    <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '2px' }}>ផ្ទះលេខ / No.</label>
                    <input type="text" value={empHouseNo} onChange={(e) => setEmpHouseNo(e.target.value)} style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '2px' }}>ផ្លូវ / St.</label>
                    <input type="text" value={empStreet} onChange={(e) => setEmpStreet(e.target.value)} style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '2px' }}>ក្រុម / Block</label>
                    <input type="text" value={empBlock} onChange={(e) => setEmpBlock(e.target.value)} style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '2px' }}>ភូមិ / Village</label>
                    <input type="text" value={empVillage} onChange={(e) => setEmpVillage(e.target.value)} style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '2px' }}>ឃុំ-សង្កាត់ / Commune</label>
                    <input type="text" value={empCommune} onChange={(e) => setEmpCommune(e.target.value)} style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '2px' }}>ក្រុង-ស្រុក-ខណ្ឌ / District</label>
                    <input type="text" value={empDistrict} onChange={(e) => setEmpDistrict(e.target.value)} style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '2px' }}>រាជធានី-ខេត្ត / Province</label>
                    <input type="text" value={empProvince} onChange={(e) => setEmpProvince(e.target.value)} style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '2px' }}>លេខទូរស័ព្ទ / Tel</label>
                    <input type="text" value={empPhone} onChange={(e) => setEmpPhone(e.target.value)} style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
                  </div>
                </div>
              </div>

              {/* Quick Import from Suspension Request */}
              {suspensions.length > 0 && (
                <div style={{ backgroundColor: '#f0fdf4', border: '1px solid #86efac', borderRadius: '10px', padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: '#166534' }}>
                    📥 ទាញឈ្មោះបុគ្គលិក Auto-Tick ពីសំណើព្យួរការងារ (Optional)៖
                  </span>
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) handleImportFromSuspension(e.target.value);
                      e.target.value = '';
                    }}
                    style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #86efac', fontSize: '12px', backgroundColor: '#ffffff' }}
                  >
                    <option value="">-- ជ្រើសរើសសំណើព្យួរការងារដើម្បី Auto-Tick --</option>
                    {suspensions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.letterNo || s.refNo} ({s.totalWorkers} នាក់)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* 2. Auto-Tick Worker Picker */}
              <WorkbookEmployeePicker
                employees={employees}
                selectedWorkers={selectedWorkers}
                onChangeWorkers={handleWorkersChange}
              />

              {/* 3. Issue Date & Location */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '11.5px', fontWeight: 600, display: 'block', marginBottom: '3px' }}>ទីកន្លែងចេញវិញ្ញាបនបត្រ</label>
                  <input type="text" value={issueLocation} onChange={(e) => setIssueLocation(e.target.value)} style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }} />
                </div>
                <div>
                  <label style={{ fontSize: '11.5px', fontWeight: 600, display: 'block', marginBottom: '3px' }}>កាលបរិច្ឆេទចេញវិញ្ញាបនបត្រ</label>
                  <input type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }} />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '8px', borderTop: '1px solid #e2e8f0' }}>
                <button type="button" onClick={() => setIsModalOpen(false)} style={{ padding: '9px 18px', backgroundColor: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '8px', fontWeight: 600, fontSize: '13px' }}>
                  បោះបង់
                </button>
                <button type="submit" disabled={isSubmitting} className="btn-primary" style={{ padding: '9px 22px', fontSize: '13.5px' }}>
                  {isSubmitting ? 'កំពុងបង្កើត...' : `✓ បង្កើតវិញ្ញាបនបត្រ (${selectedWorkers.length} នាក់)`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
