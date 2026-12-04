'use client';

import React, { useMemo, useState } from 'react';
import {
  WorkbookEmployeeSource,
  WorkbookWorkerForm,
  employeeToWorkbookWorker,
  matchEmployeeToken,
  matchEmployeesByBulkInput,
} from '@/lib/workbookCertUtils';
import { getEmployeeDisplayNameKh, normalizeGenderKh, normalizeSearchText } from '@/lib/suspensionUtils';

export function WorkbookEmployeePicker({
  employees,
  selectedWorkers,
  onChangeWorkers,
}: {
  employees: WorkbookEmployeeSource[];
  selectedWorkers: WorkbookWorkerForm[];
  onChangeWorkers: (workers: WorkbookWorkerForm[]) => void;
}) {
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [lineFilter, setLineFilter] = useState('ALL');
  const [autoTickOnExact, setAutoTickOnExact] = useState(true);
  const [showBulkPaste, setShowBulkPaste] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [bulkResult, setBulkResult] = useState<{
    matched: number;
    unmatched: string[];
  } | null>(null);

  const selectedDbIds = useMemo(() => {
    const s = new Set<string>();
    for (const w of selectedWorkers) {
      if (w.employeeDbId) s.add(w.employeeDbId);
    }
    return s;
  }, [selectedWorkers]);

  const departments = useMemo(() => {
    const s = new Set<string>();
    employees.forEach((e) => {
      if (e.department) s.add(e.department);
    });
    return Array.from(s).sort();
  }, [employees]);

  const lines = useMemo(() => {
    const s = new Set<string>();
    employees.forEach((e) => {
      if (e.line) s.add(e.line);
    });
    return Array.from(s).sort();
  }, [employees]);

  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      if (deptFilter !== 'ALL' && emp.department !== deptFilter) return false;
      if (lineFilter !== 'ALL' && (emp.line || '') !== lineFilter) return false;
      if (search.trim()) return matchEmployeeToken(emp, search);
      return true;
    });
  }, [employees, deptFilter, lineFilter, search]);

  const toggleEmployee = (emp: WorkbookEmployeeSource) => {
    if (selectedDbIds.has(emp.id)) {
      onChangeWorkers(selectedWorkers.filter((w) => w.employeeDbId !== emp.id));
    } else {
      onChangeWorkers([...selectedWorkers, employeeToWorkbookWorker(emp)]);
    }
  };

  const handleSearchChange = (val: string) => {
    setSearch(val);
    if (!autoTickOnExact) return;

    const clean = normalizeSearchText(val);
    if (clean.length < 2) return;

    const exactMatches = employees.filter((emp) => {
      const kh1 = normalizeSearchText(`${emp.lastNameKh || ''} ${emp.firstNameKh || ''}`);
      const kh2 = normalizeSearchText(`${emp.firstNameKh || ''} ${emp.lastNameKh || ''}`);
      const en1 = normalizeSearchText(`${emp.firstNameEn || ''} ${emp.lastNameEn || ''}`);
      const empId = normalizeSearchText(emp.employeeId || '');
      const cardNo = normalizeSearchText(emp.cardNo || '');
      return (
        kh1 === clean ||
        kh2 === clean ||
        en1 === clean ||
        empId === clean ||
        (cardNo !== '' && cardNo === clean)
      );
    });

    if (exactMatches.length === 1) {
      const target = exactMatches[0];
      if (!selectedDbIds.has(target.id)) {
        onChangeWorkers([...selectedWorkers, employeeToWorkbookWorker(target)]);
      }
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredEmployees.length > 0) {
        const next = [...selectedWorkers];
        const existing = new Set(selectedDbIds);
        for (const emp of filteredEmployees) {
          if (!existing.has(emp.id)) {
            next.push(employeeToWorkbookWorker(emp));
            existing.add(emp.id);
          }
        }
        onChangeWorkers(next);
        setSearch('');
      }
    }
  };

  const handleTickAllFiltered = () => {
    const next = [...selectedWorkers];
    const existing = new Set(selectedDbIds);
    for (const emp of filteredEmployees) {
      if (!existing.has(emp.id)) {
        next.push(employeeToWorkbookWorker(emp));
        existing.add(emp.id);
      }
    }
    onChangeWorkers(next);
  };

  const handleUntickAllFiltered = () => {
    const fIds = new Set(filteredEmployees.map((e) => e.id));
    onChangeWorkers(selectedWorkers.filter((w) => !w.employeeDbId || !fIds.has(w.employeeDbId)));
  };

  const handleBulkAutoTick = () => {
    const { matchedEmployees, unmatchedTokens } = matchEmployeesByBulkInput(employees, bulkText);
    const next = [...selectedWorkers];
    const existing = new Set(selectedDbIds);
    let added = 0;
    for (const emp of matchedEmployees) {
      if (!existing.has(emp.id)) {
        next.push(employeeToWorkbookWorker(emp as WorkbookEmployeeSource));
        existing.add(emp.id);
        added++;
      }
    }
    onChangeWorkers(next);
    setBulkResult({ matched: matchedEmployees.length, unmatched: unmatchedTokens });
    if (added > 0 && unmatchedTokens.length === 0) setBulkText('');
  };

  return (
    <div
      style={{
        backgroundColor: '#f8fafc',
        border: '1.5px solid #bfdbfe',
        borderRadius: '12px',
        padding: '14px',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#1e3a8a' }} className="kh-text">
            ☑️ Auto-Tick បុគ្គលិកតាមឈ្មោះ (ដើម្បីបង្កើតវិញ្ញាបនបត្រមុខរបរសៀវភៅការងារ)
          </div>
          <div style={{ fontSize: '11.5px', color: '#475569' }}>
            ពេល Tick ឈ្មោះ ប្រព័ន្ធនឹង Auto-tick ប្រអប់ភេទ ស្ថានភាពគ្រួសារ ទំនាក់ទំនងអាសន្ន និងបំពេញទិន្នន័យគ្រប់ប្រអប់ដោយស្វ័យប្រវត្តិ!
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span
            style={{
              backgroundColor: '#2563eb',
              color: '#ffffff',
              padding: '4px 10px',
              borderRadius: '20px',
              fontSize: '12px',
              fontWeight: 700,
            }}
          >
            បានជ្រើសរើស៖ {selectedWorkers.length} នាក់
          </span>
          <button
            type="button"
            onClick={() => setShowBulkPaste(!showBulkPaste)}
            style={{
              padding: '5px 10px',
              borderRadius: '8px',
              border: '1px solid #818cf8',
              backgroundColor: showBulkPaste ? '#4f46e5' : '#eef2ff',
              color: showBulkPaste ? '#ffffff' : '#3730a3',
              fontSize: '11.5px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            📋 បិទភ្ជាប់ឈ្មោះ/ID ច្រើននាក់ (Bulk Auto-Tick)
          </button>
        </div>
      </div>

      {showBulkPaste && (
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #c7d2fe',
            borderRadius: '10px',
            padding: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div style={{ fontSize: '12px', fontWeight: 700, color: '#312e81' }}>
            ⚡ Copy/Paste ឈ្មោះ ឬ ID កម្មករ (មួយបន្ទាត់ម្នាក់ ឬក្បៀស `,`) ដើម្បី Auto-Tick ភ្លាមៗ៖
          </div>
          <textarea
            rows={3}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder="ឧទាហរណ៍៖&#10;សុខ ដារ៉ា&#10;EMP-0015"
            style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12.5px', fontFamily: 'inherit' }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ fontSize: '11.5px', color: '#475569' }}>
              {bulkResult && (
                <span>
                  ✅ រកឃើញ <strong style={{ color: '#15803d' }}>{bulkResult.matched} នាក់</strong>
                  {bulkResult.unmatched.length > 0 && (
                    <span style={{ color: '#dc2626', marginLeft: '8px' }}>
                      • មិនឃើញ ({bulkResult.unmatched.length}): {bulkResult.unmatched.join(', ')}
                    </span>
                  )}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handleBulkAutoTick}
              disabled={!bulkText.trim()}
              style={{
                padding: '6px 14px',
                backgroundColor: '#4f46e5',
                color: '#ffffff',
                borderRadius: '7px',
                fontSize: '12px',
                fontWeight: 700,
              }}
            >
              ⚡ Auto-Tick តាមឈ្មោះទាំងអស់
            </button>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(240px, 2fr) minmax(140px, 1fr) minmax(120px, 1fr)', gap: '8px' }}>
        <input
          type="text"
          value={search}
          onChange={(e) => handleSearchChange(e.target.value)}
          onKeyDown={handleSearchKeyDown}
          placeholder="🔍 វាយឈ្មោះ (ខ្មែរ/ឡាតាំង), ID, អត្តសញ្ញាណប័ណ្ណ (Enter = Tick ទាំងអស់)..."
          style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1.5px solid #93c5fd', fontSize: '12.5px', backgroundColor: '#ffffff' }}
        />
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12.5px', backgroundColor: '#ffffff' }}
        >
          <option value="ALL">🏢 គ្រប់ផ្នែក ({employees.length})</option>
          {departments.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
        <select
          value={lineFilter}
          onChange={(e) => setLineFilter(e.target.value)}
          style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12.5px', backgroundColor: '#ffffff' }}
        >
          <option value="ALL">🧵 គ្រប់ Line</option>
          {lines.map((l) => (
            <option key={l} value={l}>Line {l}</option>
          ))}
        </select>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', fontSize: '11.5px' }}>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer', color: '#1e40af', fontWeight: 600 }}>
          <input type="checkbox" checked={autoTickOnExact} onChange={(e) => setAutoTickOnExact(e.target.checked)} />
          <span>⚡ Auto-Tick ភ្លាមៗពេលវាយត្រូវឈ្មោះ ឬ ID ពេញ</span>
        </label>

        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            type="button"
            onClick={handleTickAllFiltered}
            style={{ padding: '4px 10px', backgroundColor: '#dcfce7', color: '#15803d', border: '1px solid #86efac', borderRadius: '6px', fontSize: '11.5px', fontWeight: 700 }}
          >
            ✓ Auto-Tick អ្នករកឃើញ ({filteredEmployees.length})
          </button>
          <button
            type="button"
            onClick={handleUntickAllFiltered}
            style={{ padding: '4px 10px', backgroundColor: '#fff1f2', color: '#be123c', border: '1px solid #fecdd3', borderRadius: '6px', fontSize: '11.5px', fontWeight: 700 }}
          >
            ✕ ដក Tick ក្រុមនេះ
          </button>
        </div>
      </div>

      <div style={{ maxHeight: '220px', overflowY: 'auto', backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
        {filteredEmployees.length === 0 ? (
          <div style={{ padding: '18px', textAlign: 'center', color: '#94a3b8', fontSize: '12.5px' }}>
            រកមិនឃើញបុគ្គលិកត្រូវនឹងការស្វែងរកឡើយ
          </div>
        ) : (
          filteredEmployees.map((emp) => {
            const isChecked = selectedDbIds.has(emp.id);
            const nameKh = getEmployeeDisplayNameKh(emp);
            const nameEn = `${emp.firstNameEn || ''} ${emp.lastNameEn || ''}`.trim();
            const genderKh = normalizeGenderKh(emp.gender);

            return (
              <div
                key={emp.id}
                onClick={() => toggleEmployee(emp)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '7px 12px',
                  borderBottom: '1px solid #f1f5f9',
                  cursor: 'pointer',
                  backgroundColor: isChecked ? '#eff6ff' : 'transparent',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => {}}
                    style={{ width: '16px', height: '16px', accentColor: '#2563eb' }}
                  />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '12.5px', color: '#0f172a' }} className="kh-text">
                      {nameKh}{' '}
                      {nameEn && nameKh !== nameEn && (
                        <span style={{ fontWeight: 500, color: '#64748b', fontSize: '11.5px' }}>({nameEn})</span>
                      )}
                    </div>
                    <div style={{ fontSize: '11px', color: '#475569', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <span>🆔 {emp.employeeId}</span>
                      <span>👤 {genderKh}</span>
                      <span>💼 {emp.position} / {emp.department}</span>
                      {emp.nationalId && <span>🪪 {emp.nationalId}</span>}
                      {emp.basicSalary !== undefined && emp.basicSalary !== null && (
                        <span>💵 ${Number(emp.basicSalary).toFixed(2)}</span>
                      )}
                    </div>
                  </div>
                </div>
                {isChecked && (
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#15803d', backgroundColor: '#dcfce7', padding: '2px 8px', borderRadius: '6px', flexShrink: 0 }}>
                    ✓ Auto-Ticked
                  </span>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
