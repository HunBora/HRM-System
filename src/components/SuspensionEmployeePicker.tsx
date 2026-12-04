'use client';

import React, { useMemo, useState } from 'react';
import {
  EmployeeSource,
  SuspensionEmployeeRow,
  employeeToSuspensionRow,
  getEmployeeDisplayNameKh,
  matchEmployeeToken,
  matchEmployeesByBulkInput,
  normalizeGenderKh,
  normalizeSearchText,
} from '@/lib/suspensionUtils';

interface PickerProps {
  employees: EmployeeSource[];
  selectedRows: SuspensionEmployeeRow[];
  onChangeRows: (rows: SuspensionEmployeeRow[]) => void;
  defaultDuration: string;
}

export function SuspensionEmployeePicker({
  employees,
  selectedRows,
  onChangeRows,
  defaultDuration,
}: PickerProps) {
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
    const set = new Set<string>();
    for (const r of selectedRows) {
      if (r.employeeDbId) set.add(r.employeeDbId);
    }
    return set;
  }, [selectedRows]);

  const departments = useMemo(() => {
    const set = new Set<string>();
    employees.forEach((e) => {
      if (e.department) set.add(e.department);
    });
    return Array.from(set).sort();
  }, [employees]);

  const lines = useMemo(() => {
    const set = new Set<string>();
    employees.forEach((e) => {
      if (e.line) set.add(e.line);
    });
    return Array.from(set).sort();
  }, [employees]);

  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      if (deptFilter !== 'ALL' && emp.department !== deptFilter) return false;
      if (lineFilter !== 'ALL' && (emp.line || '') !== lineFilter) return false;
      if (search.trim()) {
        return matchEmployeeToken(emp, search);
      }
      return true;
    });
  }, [employees, deptFilter, lineFilter, search]);

  const toggleEmployee = (emp: EmployeeSource) => {
    if (selectedDbIds.has(emp.id)) {
      onChangeRows(selectedRows.filter((r) => r.employeeDbId !== emp.id));
    } else {
      onChangeRows([...selectedRows, employeeToSuspensionRow(emp, defaultDuration)]);
    }
  };

  const handleSearchChange = (val: string) => {
    setSearch(val);
    if (!autoTickOnExact) return;

    const clean = normalizeSearchText(val);
    if (clean.length < 2) return;

    // Auto-tick if exact full Khmer name, English name, or exact Employee ID matches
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
        onChangeRows([...selectedRows, employeeToSuspensionRow(target, defaultDuration)]);
      }
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredEmployees.length > 0) {
        const nextRows = [...selectedRows];
        const existing = new Set(selectedDbIds);
        for (const emp of filteredEmployees) {
          if (!existing.has(emp.id)) {
            nextRows.push(employeeToSuspensionRow(emp, defaultDuration));
            existing.add(emp.id);
          }
        }
        onChangeRows(nextRows);
        setSearch('');
      }
    }
  };

  const handleTickAllFiltered = () => {
    const nextRows = [...selectedRows];
    const existing = new Set(selectedDbIds);
    for (const emp of filteredEmployees) {
      if (!existing.has(emp.id)) {
        nextRows.push(employeeToSuspensionRow(emp, defaultDuration));
        existing.add(emp.id);
      }
    }
    onChangeRows(nextRows);
  };

  const handleUntickAllFiltered = () => {
    const filteredIds = new Set(filteredEmployees.map((e) => e.id));
    onChangeRows(selectedRows.filter((r) => !r.employeeDbId || !filteredIds.has(r.employeeDbId)));
  };

  const handleBulkAutoTick = () => {
    const { matchedEmployees, unmatchedTokens } = matchEmployeesByBulkInput(employees, bulkText);
    const nextRows = [...selectedRows];
    const existing = new Set(selectedDbIds);
    let newlyAdded = 0;
    for (const emp of matchedEmployees) {
      if (!existing.has(emp.id)) {
        nextRows.push(employeeToSuspensionRow(emp, defaultDuration));
        existing.add(emp.id);
        newlyAdded++;
      }
    }
    onChangeRows(nextRows);
    setBulkResult({
      matched: matchedEmployees.length,
      unmatched: unmatchedTokens,
    });
    if (newlyAdded > 0 && unmatchedTokens.length === 0) {
      setBulkText('');
    }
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
      {/* Top Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '8px',
        }}
      >
        <div>
          <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#1e3a8a' }} className="kh-text">
            ☑️ ជ្រើសរើសកម្មករនិយោជិតព្យួរការងារ (Auto-Tick & Auto-Fill តាមឈ្មោះ)
          </div>
          <div style={{ fontSize: '11.5px', color: '#475569' }}>
            ពេល Tick ឈ្មោះបុគ្គលិក ទិន្នន័យគ្រប់ជួរឈរ (ភេទ, ថ្ងៃកំណើត, អត្តសញ្ញាណប័ណ្ណ, ប.ស.ស., តួនាទី, ថ្ងៃចូលធ្វើការ) នឹងបំពេញអូតូ!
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
            បានជ្រើសរើស៖ {selectedRows.length} នាក់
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

      {/* Bulk Paste Drawer */}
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
            ⚡ បញ្ចូល ឬ Copy/Paste ឈ្មោះបុគ្គលិក ឬអត្តលេខ (មួយបន្ទាត់ម្នាក់ ឬផ្តាច់ដោយក្បៀស `,`) ដើម្បី Auto-Tick ភ្លាមៗ៖
          </div>
          <textarea
            rows={3}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder="ឧទាហរណ៍៖&#10;សុខ ចាន់ណា&#10;EMP-0012&#10;កែវ ស្រីមុំ, លី ដារ៉ា"
            style={{
              width: '100%',
              padding: '8px 10px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '12.5px',
              fontFamily: 'inherit',
            }}
          />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ fontSize: '11.5px', color: '#475569' }}>
              {bulkResult && (
                <span>
                  ✅ រកឃើញ & Auto-Tick បាន <strong style={{ color: '#15803d' }}>{bulkResult.matched} នាក់</strong>
                  {bulkResult.unmatched.length > 0 && (
                    <span style={{ color: '#dc2626', marginLeft: '8px' }}>
                      • មិនទាន់ឃើញ ({bulkResult.unmatched.length}): {bulkResult.unmatched.join(', ')}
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
                cursor: bulkText.trim() ? 'pointer' : 'not-allowed',
                opacity: bulkText.trim() ? 1 : 0.5,
              }}
            >
              ⚡ Auto-Tick តាមឈ្មោះទាំងអស់
            </button>
          </div>
        </div>
      )}

      {/* Search + Department / Line Filter Bar */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(240px, 2fr) minmax(140px, 1fr) minmax(120px, 1fr)',
          gap: '8px',
        }}
      >
        <div style={{ position: 'relative' }}>
          <input
            type="text"
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder="🔍 វាយឈ្មោះ, ID, លេខកាត, ប.ស.ស. (ចុច Enter ដើម្បី Auto-Tick)..."
            style={{
              width: '100%',
              padding: '8px 12px',
              borderRadius: '8px',
              border: '1.5px solid #93c5fd',
              fontSize: '12.5px',
              backgroundColor: '#ffffff',
            }}
          />
        </div>

        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          style={{
            padding: '8px 10px',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            fontSize: '12.5px',
            backgroundColor: '#ffffff',
          }}
        >
          <option value="ALL">🏢 គ្រប់ផ្នែក ({employees.length})</option>
          {departments.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <select
          value={lineFilter}
          onChange={(e) => setLineFilter(e.target.value)}
          style={{
            padding: '8px 10px',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            fontSize: '12.5px',
            backgroundColor: '#ffffff',
          }}
        >
          <option value="ALL">🧵 គ្រប់ Line</option>
          {lines.map((l) => (
            <option key={l} value={l}>
              Line {l}
            </option>
          ))}
        </select>
      </div>

      {/* Quick Action Controls */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '8px',
          fontSize: '11.5px',
        }}
      >
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer', color: '#1e40af', fontWeight: 600 }}>
          <input
            type="checkbox"
            checked={autoTickOnExact}
            onChange={(e) => setAutoTickOnExact(e.target.checked)}
          />
          <span>⚡ Auto-Tick ភ្លាមៗពេលវាយត្រូវឈ្មោះ ឬ ID ពេញ</span>
        </label>

        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleTickAllFiltered}
            style={{
              padding: '4px 10px',
              backgroundColor: '#dcfce7',
              color: '#15803d',
              border: '1px solid #86efac',
              borderRadius: '6px',
              fontSize: '11.5px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            ✓ Auto-Tick អ្នករកឃើញទាំងអស់ ({filteredEmployees.length})
          </button>
          <button
            type="button"
            onClick={handleUntickAllFiltered}
            style={{
              padding: '4px 10px',
              backgroundColor: '#fff1f2',
              color: '#be123c',
              border: '1px solid #fecdd3',
              borderRadius: '6px',
              fontSize: '11.5px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            ✕ ដក Tick ក្រុមនេះ
          </button>
        </div>
      </div>

      {/* Scrollable Checklist */}
      <div
        style={{
          maxHeight: '240px',
          overflowY: 'auto',
          backgroundColor: '#ffffff',
          borderRadius: '8px',
          border: '1px solid #e2e8f0',
        }}
      >
        {filteredEmployees.length === 0 ? (
          <div style={{ padding: '20px', textAlign: 'center', color: '#94a3b8', fontSize: '12.5px' }}>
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
                    style={{ width: '16px', height: '16px', cursor: 'pointer', accentColor: '#2563eb' }}
                  />
                  {emp.photoUrl ? (
                    <img
                      src={emp.photoUrl}
                      alt=""
                      style={{ width: '28px', height: '28px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        backgroundColor: isChecked ? '#2563eb' : '#cbd5e1',
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        fontSize: '12px',
                        flexShrink: 0,
                      }}
                    >
                      {nameKh.charAt(0) || 'E'}
                    </div>
                  )}
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '12.5px', color: '#0f172a' }} className="kh-text">
                      {nameKh}{' '}
                      {nameEn && nameKh !== nameEn && (
                        <span style={{ fontWeight: 500, color: '#64748b', fontSize: '11.5px' }}>
                          ({nameEn})
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '11px', color: '#475569', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <span>🆔 {emp.employeeId}</span>
                      <span>👤 {genderKh}</span>
                      <span>
                        🏢 {emp.position} / {emp.department}
                        {emp.line ? ` (Line ${emp.line})` : ''}
                      </span>
                      {emp.nssfNo && <span>🏥 ប.ស.ស: {emp.nssfNo}</span>}
                      {emp.nationalId && <span>🪪 {emp.nationalId}</span>}
                    </div>
                  </div>
                </div>

                {isChecked && (
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      color: '#15803d',
                      backgroundColor: '#dcfce7',
                      padding: '2px 8px',
                      borderRadius: '6px',
                      flexShrink: 0,
                    }}
                  >
                    ✓ Auto-Filled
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

export function PersonAutoFillSelect({
  employees,
  valueName,
  onSelectPerson,
  placeholder = '🔍 ស្វែងរកឈ្មោះដើម្បី Auto-fill...',
}: {
  employees: EmployeeSource[];
  valueName: string;
  onSelectPerson: (emp: EmployeeSource) => void;
  placeholder?: string;
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const matches = useMemo(() => {
    const q = query.trim();
    if (!q) return employees.slice(0, 15);
    return employees.filter((e) => matchEmployeeToken(e, q)).slice(0, 20);
  }, [employees, query]);

  return (
    <div style={{ position: 'relative' }}>
      <input
        type="text"
        value={open ? query : valueName ? `${valueName}` : query}
        onFocus={() => {
          setQuery('');
          setOpen(true);
        }}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        placeholder={placeholder}
        style={{
          width: '100%',
          padding: '7px 10px',
          borderRadius: '7px',
          border: '1px solid #cbd5e1',
          fontSize: '12.5px',
          backgroundColor: '#ffffff',
        }}
      />
      {open && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 120 }} onClick={() => setOpen(false)} />
          <div
            style={{
              position: 'absolute',
              top: '100%',
              left: 0,
              right: 0,
              marginTop: '3px',
              backgroundColor: '#ffffff',
              border: '1px solid #cbd5e1',
              borderRadius: '8px',
              boxShadow: '0 10px 25px rgba(0,0,0,0.12)',
              maxHeight: '200px',
              overflowY: 'auto',
              zIndex: 130,
            }}
          >
            {matches.length === 0 ? (
              <div style={{ padding: '10px', fontSize: '12px', color: '#94a3b8', textAlign: 'center' }}>
                មិនមានទិន្នន័យត្រូវគ្នា
              </div>
            ) : (
              matches.map((emp) => (
                <div
                  key={emp.id}
                  onClick={() => {
                    onSelectPerson(emp);
                    setOpen(false);
                    setQuery('');
                  }}
                  style={{
                    padding: '7px 10px',
                    borderBottom: '1px solid #f1f5f9',
                    cursor: 'pointer',
                    fontSize: '12px',
                  }}
                >
                  <div style={{ fontWeight: 700, color: '#0f172a' }}>
                    {getEmployeeDisplayNameKh(emp)} ({emp.employeeId})
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748b' }}>
                    {emp.position} • {emp.department}
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}
