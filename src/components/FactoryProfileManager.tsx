'use client';

import React, { useState } from 'react';
import Swal from 'sweetalert2';
import { FactoryProfileItem, formatFactoryFullAddress } from '@/lib/factoryProfiles';

const EMPTY_FACTORY: Omit<FactoryProfileItem, 'id'> = {
  name: '',
  nameKh: '',
  enterpriseNature: 'ផលិតសម្លៀកបំពាក់',
  tinNo: '',
  registrationNo: '',
  mlvtRegNo: '',
  mlvtRegDate: '',
  employerNameKh: '',
  employerNameEn: '',
  employerGender: 'MALE',
  employerNationality: 'ខ្មែរ',
  representativeRole: 'នាយកក្រុមហ៊ុន / តំណាងនិយោជក',
  houseNo: '',
  street: '',
  block: '',
  village: '',
  commune: '',
  district: '',
  province: 'ភ្នំពេញ',
  phone: '',
  issueLocation: 'រាជធានីភ្នំពេញ',
  departmentKeywords: '',
  isDefault: false,
};

export function FactoryProfileManager({
  initialFactories = [],
  defaultCompanyName = '',
  onChangeFactories,
}: {
  initialFactories?: FactoryProfileItem[];
  defaultCompanyName?: string;
  onChangeFactories?: (factories: FactoryProfileItem[]) => void;
}) {
  const [factories, setFactories] = useState<FactoryProfileItem[]>(initialFactories);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<FactoryProfileItem, 'id'>>({
    ...EMPTY_FACTORY,
    name: initialFactories.length === 0 ? defaultCompanyName : '',
    isDefault: initialFactories.length === 0,
  });
  const [isSaving, setIsSaving] = useState(false);

  const syncList = (next: FactoryProfileItem[]) => {
    const sorted = [...next].sort((a, b) => {
      if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    setFactories(sorted);
    onChangeFactories?.(sorted);
  };

  const handleEdit = (f: FactoryProfileItem) => {
    setEditingId(f.id);
    setForm({
      name: f.name || '',
      nameKh: f.nameKh || f.name || '',
      enterpriseNature: f.enterpriseNature || 'ផលិតសម្លៀកបំពាក់',
      tinNo: f.tinNo || '',
      registrationNo: f.registrationNo || '',
      mlvtRegNo: f.mlvtRegNo || '',
      mlvtRegDate: f.mlvtRegDate || '',
      employerNameKh: f.employerNameKh || '',
      employerNameEn: f.employerNameEn || '',
      employerGender: f.employerGender === 'FEMALE' ? 'FEMALE' : 'MALE',
      employerNationality: f.employerNationality || 'ខ្មែរ',
      representativeRole: f.representativeRole || 'នាយកក្រុមហ៊ុន / តំណាងនិយោជក',
      houseNo: f.houseNo || '',
      street: f.street || '',
      block: f.block || '',
      village: f.village || '',
      commune: f.commune || '',
      district: f.district || '',
      province: f.province || 'ភ្នំពេញ',
      phone: f.phone || '',
      issueLocation: f.issueLocation || 'រាជធានីភ្នំពេញ',
      departmentKeywords: f.departmentKeywords || '',
      isDefault: Boolean(f.isDefault),
    });
  };

  const handleReset = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FACTORY, isDefault: factories.length === 0 });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      Swal.fire({ icon: 'warning', title: 'សូមបញ្ចូលឈ្មោះរោងចក្រ' });
      return;
    }

    setIsSaving(true);
    try {
      const url = editingId ? `/api/factories/${editingId}` : '/api/factories';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save factory');

      const saved: FactoryProfileItem = data.factory;
      let next = factories.map((item) => (saved.isDefault ? { ...item, isDefault: false } : item));
      const idx = next.findIndex((item) => item.id === saved.id);
      if (idx >= 0) {
        next[idx] = saved;
      } else {
        next = [...next, saved];
      }
      syncList(next);
      handleReset();
      Swal.fire({
        icon: 'success',
        title: 'រក្សាទុកព័ត៌មានរោងចក្រជោគជ័យ!',
        text: `រោងចក្រ "${saved.name}" នឹង Auto-Fill ដោយស្វ័យប្រវត្តិក្នុងទម្រង់ក្រសួងទាំងអស់។`,
        timer: 2000,
        showConfirmButton: false,
      });
    } catch (err: any) {
      Swal.fire({ icon: 'error', title: 'បរាជ័យ', text: err.message });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (f: FactoryProfileItem) => {
    const confirm = await Swal.fire({
      icon: 'warning',
      title: `លុបរោងចក្រ "${f.name}"?`,
      showCancelButton: true,
      confirmButtonText: 'លុប',
      cancelButtonText: 'បោះបង់',
      confirmButtonColor: '#ef4444',
    });
    if (!confirm.isConfirmed) return;

    const res = await fetch(`/api/factories/${f.id}`, { method: 'DELETE' });
    if (res.ok) {
      syncList(factories.filter((item) => item.id !== f.id));
      if (editingId === f.id) handleReset();
    }
  };

  const handleSetDefault = async (f: FactoryProfileItem) => {
    const res = await fetch(`/api/factories/${f.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isDefault: true }),
    });
    if (res.ok) {
      syncList(factories.map((item) => ({ ...item, isDefault: item.id === f.id })));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div>
        <h2 className="kh-text" style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
          🏭 គ្រប់គ្រងព័ត៌មានរោងចក្រ / សហគ្រាស (Multi-Factory Auto-Fill Profiles)
        </h2>
        <p style={{ margin: '4px 0 0 0', fontSize: '0.84rem', color: '#64748b' }}>
          រក្សាទុក TIN, លេខចុះបញ្ជីពាណិជ្ជកម្ម (MOC), លេខចុះបញ្ជីក្រសួងការងារ (MLVT), អាសយដ្ឋាន និងឈ្មោះម្ចាស់/តំណាងតាមរោងចក្រនីមួយៗ — ពេលបង្កើតសៀវភៅការងារ ឬព្យួរការងារ វានឹង <strong>Auto-Fill</strong> ដោយមិនបាច់វាយឡើងវិញ។
        </p>
      </div>

      {/* Existing Factories Table */}
      <div style={{ border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden', backgroundColor: '#ffffff' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="table" style={{ width: '100%', fontSize: '12.5px' }}>
            <thead>
              <tr style={{ backgroundColor: '#f8fafc' }}>
                <th>ឈ្មោះរោងចក្រ / សហគ្រាស</th>
                <th>លេខ TIN (GDT)</th>
                <th>លេខចុះបញ្ជីពាណិជ្ជកម្ម (MOC)</th>
                <th>លេខ MLVT</th>
                <th>ម្ចាស់ / តំណាង</th>
                <th>ពាក្យគន្លឹះផ្នែក (Auto-Match)</th>
                <th style={{ textAlign: 'center' }}>សកម្មភាព</th>
              </tr>
            </thead>
            <tbody>
              {factories.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>
                    មិនទាន់មានរោងចក្ររក្សាទុកនៅឡើយទេ — សូមបំពេញទម្រង់ខាងក្រោមដើម្បីបន្ថែមរោងចក្រ!
                  </td>
                </tr>
              ) : (
                factories.map((f) => (
                  <tr key={f.id}>
                    <td>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>
                        {f.isDefault && <span style={{ color: '#eab308', marginRight: '4px' }}>⭐</span>}
                        {f.name}
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>
                        {f.enterpriseNature} {formatFactoryFullAddress(f) ? `• ${formatFactoryFullAddress(f)}` : ''}
                      </div>
                    </td>
                    <td style={{ fontWeight: 600, color: '#0369a1' }}>{f.tinNo || '-'}</td>
                    <td style={{ fontWeight: 600, color: '#15803d' }}>{f.registrationNo || '-'}</td>
                    <td>{f.mlvtRegNo || '-'}</td>
                    <td>
                      <div>{f.employerNameKh || f.employerNameEn || '-'}</div>
                      {f.phone && <div style={{ fontSize: '11px', color: '#64748b' }}>{f.phone}</div>}
                    </td>
                    <td style={{ fontSize: '11px', color: '#475569' }}>{f.departmentKeywords || '-'}</td>
                    <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: '6px' }}>
                        {!f.isDefault && (
                          <button
                            type="button"
                            onClick={() => handleSetDefault(f)}
                            style={{ padding: '4px 8px', backgroundColor: '#fef9c3', color: '#854d0e', border: '1px solid #fde047', borderRadius: '6px', fontSize: '11px', fontWeight: 700 }}
                          >
                            ⭐ Default
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleEdit(f)}
                          style={{ padding: '4px 9px', backgroundColor: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', borderRadius: '6px', fontSize: '11px', fontWeight: 700 }}
                        >
                          ✏️ កែ
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(f)}
                          style={{ padding: '4px 8px', backgroundColor: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '6px', fontSize: '11px' }}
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

      {/* Add / Edit Form */}
      <form
        onSubmit={handleSubmit}
        style={{ backgroundColor: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '12px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong style={{ fontSize: '13.5px', color: '#0f172a' }}>
            {editingId ? `✏️ កែប្រែរោងចក្រ៖ ${form.name}` : '➕ បន្ថែមរោងចក្រថ្មី'}
          </strong>
          {editingId && (
            <button type="button" onClick={handleReset} style={{ padding: '4px 10px', backgroundColor: '#e2e8f0', borderRadius: '6px', fontSize: '11.5px', fontWeight: 700 }}>
              + បង្កើតថ្មីវិញ
            </button>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px' }}>
          <div>
            <label style={{ fontSize: '11.5px', fontWeight: 700, display: 'block', marginBottom: '3px' }}>ឈ្មោះរោងចក្រ / សហគ្រាស *</label>
            <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="ឧ. G.STextileGarment(Cambodia)co.,Ltd" style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }} />
          </div>
          <div>
            <label style={{ fontSize: '11.5px', fontWeight: 700, display: 'block', marginBottom: '3px' }}>ប្រភេទសហគ្រាស / Nature of Enterprise</label>
            <input type="text" value={form.enterpriseNature} onChange={(e) => setForm({ ...form, enterpriseNature: e.target.value })} style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }} />
          </div>
          <div>
            <label style={{ fontSize: '11.5px', fontWeight: 700, display: 'block', marginBottom: '3px', color: '#0369a1' }}>លេខអត្តសញ្ញាណកម្មសារពើពន្ធ (TIN)</label>
            <input type="text" value={form.tinNo || ''} onChange={(e) => setForm({ ...form, tinNo: e.target.value })} placeholder="ឧ. K001-901234567" style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #7dd3fc', backgroundColor: '#f0f9ff', fontSize: '12.5px' }} />
          </div>
          <div>
            <label style={{ fontSize: '11.5px', fontWeight: 700, display: 'block', marginBottom: '3px', color: '#15803d', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>លេខចុះបញ្ជីពាណិជ្ជកម្ម (MOC Reg)</label>
            <input type="text" value={form.registrationNo || ''} onChange={(e) => setForm({ ...form, registrationNo: e.target.value })} placeholder="ឧ. Co. 1234 KH/2020 ឬ 1000123456" style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #86efac', backgroundColor: '#f0fdf4', fontSize: '12.5px' }} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
          <div>
            <label style={{ fontSize: '11.5px', fontWeight: 600, display: 'block', marginBottom: '3px' }}>លេខចុះបញ្ជីសហគ្រាសក្រសួងការងារ (MLVT)</label>
            <input type="text" value={form.mlvtRegNo || ''} onChange={(e) => setForm({ ...form, mlvtRegNo: e.target.value })} placeholder="ឧ. ០១២៣/២៦ ស.ជ.ន" style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }} />
          </div>
          <div>
            <label style={{ fontSize: '11.5px', fontWeight: 600, display: 'block', marginBottom: '3px' }}>ឈ្មោះម្ចាស់/តំណាង (ខ្មែរ)</label>
            <input type="text" value={form.employerNameKh || ''} onChange={(e) => setForm({ ...form, employerNameKh: e.target.value })} placeholder="ឧ. ហ៊ុន បូរ៉ា" style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }} />
          </div>
          <div>
            <label style={{ fontSize: '11.5px', fontWeight: 600, display: 'block', marginBottom: '3px' }}>Name in Latin (តំណាង)</label>
            <input type="text" value={form.employerNameEn || ''} onChange={(e) => setForm({ ...form, employerNameEn: e.target.value })} placeholder="ឧ. HUN BORA" style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }} />
          </div>
          <div>
            <label style={{ fontSize: '11.5px', fontWeight: 600, display: 'block', marginBottom: '3px' }}>ភេទ (តំណាង)</label>
            <select value={form.employerGender} onChange={(e) => setForm({ ...form, employerGender: e.target.value })} style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}>
              <option value="MALE">ប្រុស / Male</option>
              <option value="FEMALE">ស្រី / Female</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: '11.5px', fontWeight: 600, display: 'block', marginBottom: '3px' }}>សញ្ជាតិ</label>
            <input type="text" value={form.employerNationality} onChange={(e) => setForm({ ...form, employerNationality: e.target.value })} style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12.5px' }} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))', gap: '8px' }}>
          <div>
            <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '2px' }}>ផ្ទះលេខ / No.</label>
            <input type="text" value={form.houseNo || ''} onChange={(e) => setForm({ ...form, houseNo: e.target.value })} style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
          </div>
          <div>
            <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '2px' }}>ផ្លូវ / St.</label>
            <input type="text" value={form.street || ''} onChange={(e) => setForm({ ...form, street: e.target.value })} style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
          </div>
          <div>
            <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '2px' }}>ក្រុម / Block</label>
            <input type="text" value={form.block || ''} onChange={(e) => setForm({ ...form, block: e.target.value })} style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
          </div>
          <div>
            <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '2px' }}>ភូមិ / Village</label>
            <input type="text" value={form.village || ''} onChange={(e) => setForm({ ...form, village: e.target.value })} style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
          </div>
          <div>
            <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '2px' }}>ឃុំ-សង្កាត់ / Commune</label>
            <input type="text" value={form.commune || ''} onChange={(e) => setForm({ ...form, commune: e.target.value })} style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
          </div>
          <div>
            <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '2px' }}>ក្រុង-ស្រុក-ខណ្ឌ / District</label>
            <input type="text" value={form.district || ''} onChange={(e) => setForm({ ...form, district: e.target.value })} style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
          </div>
          <div>
            <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '2px' }}>រាជធានី-ខេត្ត / Province</label>
            <input type="text" value={form.province || ''} onChange={(e) => setForm({ ...form, province: e.target.value })} style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
          </div>
          <div>
            <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '2px' }}>ទូរស័ព្ទ / Tel</label>
            <input type="text" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '12px', alignItems: 'end', flexWrap: 'wrap' }}>
          <div>
            <label style={{ fontSize: '11.5px', fontWeight: 600, display: 'block', marginBottom: '3px' }}>
              🔍 ពាក្យគន្លឹះផ្នែក Auto-Match (Optional — ឧ. &quot;GS, Factory 1, Sewing A&quot; ពេល Tick ឈ្មោះបុគ្គលិកនៅផ្នែកនេះ រោងចក្រនឹងរត់អូតូ!)
            </label>
            <input
              type="text"
              value={form.departmentKeywords || ''}
              onChange={(e) => setForm({ ...form, departmentKeywords: e.target.value })}
              placeholder="បំបែកដោយសញ្ញាក្បៀស (,) ឧ. Factory 1, Building A"
              style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12px' }}
            />
          </div>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '12.5px', fontWeight: 700, paddingBottom: '6px' }}>
            <input type="checkbox" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} />
            <span>⭐ កំណត់ជារោងចក្រគោល (Default)</span>
          </label>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <button
            type="submit"
            disabled={isSaving}
            style={{ padding: '9px 20px', backgroundColor: '#2563eb', color: '#ffffff', borderRadius: '8px', fontWeight: 700, fontSize: '13px' }}
          >
            {isSaving ? 'កំពុងរក្សាទុក...' : editingId ? '💾 អាប់ដេតរោងចក្រ' : '💾 រក្សាទុករោងចក្រនេះ'}
          </button>
        </div>
      </form>
    </div>
  );
}

export function FactoryQuickSelector({
  factories,
  selectedFactoryId,
  autoMatchedHint,
  onSelectFactory,
  onSaveCurrentAsFactory,
}: {
  factories: FactoryProfileItem[];
  selectedFactoryId: string;
  autoMatchedHint?: string | null;
  onSelectFactory: (factory: FactoryProfileItem) => void;
  onSaveCurrentAsFactory?: () => Promise<void> | void;
}) {
  const [saving, setSaving] = useState(false);

  const handleSaveClick = async () => {
    if (!onSaveCurrentAsFactory) return;
    setSaving(true);
    try {
      await onSaveCurrentAsFactory();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      style={{
        backgroundColor: '#eff6ff',
        border: '1.5px solid #93c5fd',
        borderRadius: '10px',
        padding: '10px 14px',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', flex: 1 }}>
          <span style={{ fontSize: '12.5px', fontWeight: 800, color: '#1e3a8a', whiteSpace: 'nowrap' }}>
            🏭 រោងចក្រ (Auto-Fill មិនបាច់វាយ)៖
          </span>
          <select
            value={selectedFactoryId}
            onChange={(e) => {
              const found = factories.find((f) => f.id === e.target.value);
              if (found) onSelectFactory(found);
            }}
            style={{
              minWidth: '240px',
              flex: '1 1 240px',
              maxWidth: '420px',
              padding: '6px 10px',
              borderRadius: '7px',
              border: '1px solid #60a5fa',
              backgroundColor: '#ffffff',
              fontSize: '12.5px',
              fontWeight: 700,
              color: '#0f172a',
            }}
          >
            {factories.length === 0 ? (
              <option value="">-- មិនទាន់មានរោងចក្ររក្សាទុក (សូមបំពេញរួចចុច ចងចាំ) --</option>
            ) : (
              <>
                <option value="">-- ជ្រើសរើសរោងចក្រដើម្បី Auto-Fill --</option>
                {factories.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.isDefault ? '⭐ ' : ''}
                    {f.name}
                    {f.tinNo ? ` | TIN: ${f.tinNo}` : ''}
                    {f.registrationNo ? ` | Reg: ${f.registrationNo}` : ''}
                  </option>
                ))}
              </>
            )}
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          {onSaveCurrentAsFactory && (
            <button
              type="button"
              onClick={handleSaveClick}
              disabled={saving}
              style={{
                padding: '6px 11px',
                backgroundColor: '#16a34a',
                color: '#ffffff',
                borderRadius: '7px',
                fontSize: '11.5px',
                fontWeight: 700,
                whiteSpace: 'nowrap',
              }}
            >
              {saving ? 'កំពុងរក្សាទុក...' : '💾 ចងចាំរោងចក្រនេះ'}
            </button>
          )}
          <a
            href="/dashboard/settings?tab=factories"
            target="_blank"
            rel="noreferrer"
            style={{
              padding: '6px 10px',
              backgroundColor: '#ffffff',
              color: '#1d4ed8',
              border: '1px solid #93c5fd',
              borderRadius: '7px',
              fontSize: '11.5px',
              fontWeight: 700,
              textDecoration: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            ⚙️ គ្រប់គ្រងរោងចក្រ
          </a>
        </div>
      </div>

      {autoMatchedHint && (
        <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#15803d' }}>
          ✨ {autoMatchedHint}
        </div>
      )}
    </div>
  );
}
