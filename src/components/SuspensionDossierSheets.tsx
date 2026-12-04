'use client';

import React from 'react';
import {
  EmployeeSource,
  EvidenceFileItem,
  MeetingAttendee,
  buildSuspensionReasonParagraph,
  buildSuspensionReasonParagraphEn,
  formatDateDDMMYYYY,
  formatDurationEn,
  formatKhmerDateParts,
  getDefaultEvidenceSummary,
  getDefaultMeetingResolutions,
  getDefaultMeetingResolutionsEn,
  getEmployeeDisplayNameKh,
  toKhmerDigits,
} from '@/lib/suspensionUtils';
import { PersonAutoFillSelect } from './SuspensionEmployeePicker';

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

interface DossierProps {
  visibleTab: 'ALL' | 'MINUTES' | 'NOTICE' | 'EVIDENCE';
  langMode: 'bilingual' | 'khmer';
  isEditMode: boolean;
  bodyFontCss: string;
  moulFontCss: string;
  bodyPx: number;
  tablePx: number;
  fontSizePt: number;
  fitScale: number;
  employees: EmployeeSource[];
  companyName: string;
  companyAddress: string;
  letterNo: string;
  refNo: string;
  reasonCategory: string;
  reasonText: string;
  totalKh: string;
  femaleKh: string;
  totalWorkersCount?: number;
  femaleWorkersCount?: number;
  durationLabel: string;
  startDate: string;
  endDate: string;
  signLocation: string;
  signDate: string;
  signatoryTitle: string;
  signatoryName: string;
  unionRepName: string;
  meetingMinutesDate: string;
  setMeetingMinutesDate: (v: string) => void;
  // Meeting Minutes state
  meetingLocation: string;
  setMeetingLocation: (v: string) => void;
  meetingTime: string;
  setMeetingTime: (v: string) => void;
  meetingAttendees: MeetingAttendee[];
  setMeetingAttendees: React.Dispatch<React.SetStateAction<MeetingAttendee[]>>;
  meetingAllowanceNote: string;
  setMeetingAllowanceNote: (v: string) => void;
  meetingResolutions: string[];
  setMeetingResolutions: React.Dispatch<React.SetStateAction<string[]>>;
  // Notice state
  noticeRefNo: string;
  setNoticeRefNo: (v: string) => void;
  noticeDate: string;
  setNoticeDate: (v: string) => void;
  noticeBodyExtra: string;
  setNoticeBodyExtra: (v: string) => void;
  // Evidence state
  evidenceSummary: string;
  setEvidenceSummary: (v: string) => void;
  evidenceFiles: EvidenceFileItem[];
  setEvidenceFiles: React.Dispatch<React.SetStateAction<EvidenceFileItem[]>>;
  companyLogo?: string | null;
}

export function SuspensionDossierSheets(props: DossierProps) {
  const {
    visibleTab,
    langMode,
    isEditMode,
    bodyFontCss,
    moulFontCss,
    bodyPx,
    fontSizePt,
    fitScale,
    employees,
    companyName,
    companyAddress,
    letterNo,
    refNo,
    reasonCategory,
    reasonText,
    totalKh,
    femaleKh,
    durationLabel,
    startDate,
    endDate,
    signLocation,
    signDate,
    signatoryTitle,
    signatoryName,
    unionRepName,
    meetingMinutesDate,
    setMeetingMinutesDate,
    meetingLocation,
    setMeetingLocation,
    meetingTime,
    setMeetingTime,
    meetingAttendees,
    setMeetingAttendees,
    meetingAllowanceNote,
    setMeetingAllowanceNote,
    meetingResolutions,
    setMeetingResolutions,
    noticeRefNo,
    setNoticeRefNo,
    noticeDate,
    setNoticeDate,
    noticeBodyExtra,
    setNoticeBodyExtra,
    evidenceSummary,
    setEvidenceSummary,
    evidenceFiles,
    setEvidenceFiles,
    companyLogo,
  } = props;

  const startParts = formatKhmerDateParts(startDate);
  const endParts = formatKhmerDateParts(endDate);
  const signParts = formatKhmerDateParts(signDate);
  const noticeParts = formatKhmerDateParts(noticeDate || signDate);
  const mottoTopPx = Number(((fontSizePt + 1) * 1.3333 * fitScale).toFixed(2));

  const totalCount = props.totalWorkersCount ?? 0;
  const femaleCount = props.femaleWorkersCount ?? 0;
  const isBi = langMode === 'bilingual';
  const enPx = Number((bodyPx * 0.84).toFixed(2));
  const enStyle: React.CSSProperties = {
    fontFamily: "'Times New Roman', Georgia, serif",
    fontSize: `${enPx}px`,
    color: '#334155',
    lineHeight: 1.42,
    marginTop: '2px',
  };

  const sheetBaseStyle: React.CSSProperties = {
    backgroundColor: '#ffffff',
    width: '210mm',
    minHeight: '296mm',
    padding: isBi ? '12mm 16mm' : '15mm 18mm',
    boxSizing: 'border-box',
    boxShadow: '0 10px 28px rgba(0,0,0,0.25)',
    color: '#0f172a',
    fontFamily: bodyFontCss,
    fontSize: `${isBi ? Number((bodyPx * 0.94).toFixed(2)) : bodyPx}px`,
    lineHeight: isBi ? 1.56 : 1.76,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'flex-start',
  };

  const startEn = formatDateDDMMYYYY(startDate);
  const endEn = formatDateDDMMYYYY(endDate);
  const durationEn = formatDurationEn(startDate, endDate);
  const effectiveResolutionsEn = getDefaultMeetingResolutionsEn({
    total: totalCount,
    female: femaleCount,
    durationEn,
    startEn,
    endEn,
  });

  const showMinutes = visibleTab === 'ALL' || visibleTab === 'MINUTES';
  const showNotice = visibleTab === 'ALL' || visibleTab === 'NOTICE';
  const showEvidence = visibleTab === 'ALL' || visibleTab === 'EVIDENCE';

  const effectiveResolutions =
    meetingResolutions.length > 0
      ? meetingResolutions
      : getDefaultMeetingResolutions({
          totalKh: totalKh || '............',
          femaleKh: femaleKh || '............',
          durationLabel,
          startStr: `${startParts.dayKh} ខែ ${startParts.monthKh} ឆ្នាំ ${startParts.yearKh}`,
          endStr: `${endParts.dayKh} ខែ ${endParts.monthKh} ឆ្នាំ ${endParts.yearKh}`,
        });

  const effectiveEvidenceText =
    evidenceSummary.trim() || getDefaultEvidenceSummary(reasonCategory, reasonText);

  const handleEvidenceFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const added: EvidenceFileItem[] = [];
    for (const file of Array.from(files)) {
      if (file.size > 3.5 * 1024 * 1024) {
        alert(`ឯកសារ "${file.name}" ធំជាង 3.5MB! សូមបង្រួមទំហំមុនពេល Upload។`);
        continue;
      }
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      added.push({
        id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: file.name.replace(/\.[^.]+$/, ''),
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
        dataUrl,
        uploadedAt: new Date().toISOString(),
      });
    }
    if (added.length > 0) {
      setEvidenceFiles((prev) => [...prev, ...added]);
    }
    e.target.value = '';
  };

  return (
    <>
      {/* ====================================================================
          ATTACHMENT 2: MEETING MINUTES (កំណត់ហេតុប្រជុំព្រមព្រៀងជាមួយកម្មករ/សហជីព)
          ==================================================================== */}
      {showMinutes && (
        <div
          className="suspension-print-sheet suspension-sheet-portrait"
          data-orientation="portrait"
          style={sheetBaseStyle}
        >
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: moulFontCss, fontSize: `${mottoTopPx}px`, fontWeight: 400, lineHeight: 1.5 }}>
              ព្រះរាជាណាចក្រកម្ពុជា
            </div>
            <div style={{ fontFamily: moulFontCss, fontSize: `${bodyPx}px`, fontWeight: 400, lineHeight: 1.5 }}>
              ជាតិ សាសនា ព្រះមហាក្សត្រ
            </div>
            {isBi && (
              <div style={{ ...enStyle, fontSize: `${Number((enPx * 0.9).toFixed(2))}px`, fontWeight: 700, letterSpacing: '0.4px' }}>
                KINGDOM OF CAMBODIA • NATION RELIGION KING
              </div>
            )}
            <KhmerOrnamentDivider />
            <div
              style={{
                fontFamily: moulFontCss,
                fontSize: `${bodyPx}px`,
                fontWeight: 400,
                margin: '4px 0 10px 0',
                lineHeight: 1.5,
              }}
            >
              កំណត់ហេតុប្រជុំពិភាក្សា និងព្រមព្រៀងស្តីពីការព្យួរកិច្ចសន្យាការងារ
              {isBi && (
                <div style={{ ...enStyle, fontWeight: 700, textTransform: 'uppercase' }}>
                  MINUTES OF CONSULTATION & AGREEMENT MEETING ON EMPLOYMENT SUSPENSION
                </div>
              )}
            </div>
          </div>

          {isEditMode && (
            <div
              className="no-print"
              style={{
                backgroundColor: '#eff6ff',
                border: '1px dashed #3b82f6',
                borderRadius: '8px',
                padding: '10px',
                marginBottom: '10px',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '8px',
                fontSize: '11.5px',
              }}
            >
              <div>
                <label style={{ fontWeight: 700, color: '#1e40af', display: 'block' }}>ថ្ងៃខែឆ្នាំប្រជុំ៖</label>
                <input
                  type="text"
                  value={meetingMinutesDate}
                  onChange={(e) => setMeetingMinutesDate(e.target.value)}
                  placeholder="ឧ. ០៥ ខែ ធ្នូ ឆ្នាំ ២០២៦"
                  style={{ width: '100%', padding: '4px 6px', border: '1px solid #93c5fd', borderRadius: '4px' }}
                />
              </div>
              <div>
                <label style={{ fontWeight: 700, color: '#1e40af', display: 'block' }}>ម៉ោងប្រជុំ៖</label>
                <input
                  type="text"
                  value={meetingTime}
                  onChange={(e) => setMeetingTime(e.target.value)}
                  placeholder="០៩:០០ ព្រឹក"
                  style={{ width: '100%', padding: '4px 6px', border: '1px solid #93c5fd', borderRadius: '4px' }}
                />
              </div>
              <div>
                <label style={{ fontWeight: 700, color: '#1e40af', display: 'block' }}>ទីកន្លែងប្រជុំ៖</label>
                <input
                  type="text"
                  value={meetingLocation}
                  onChange={(e) => setMeetingLocation(e.target.value)}
                  placeholder="បន្ទប់ប្រជុំរោងចក្រ..."
                  style={{ width: '100%', padding: '4px 6px', border: '1px solid #93c5fd', borderRadius: '4px' }}
                />
              </div>
            </div>
          )}

          <p style={{ textIndent: '36px', textAlign: 'justify', margin: '0 0 8px 0' }}>
            នៅថ្ងៃទី {meetingMinutesDate || `${signParts.dayKh} ខែ ${signParts.monthKh} ឆ្នាំ ${signParts.yearKh}`} វេលាម៉ោង{' '}
            {meetingTime || '០៩:០០ ព្រឹក'} នៅ {meetingLocation || companyAddress || 'បន្ទប់ប្រជុំរបស់ក្រុមហ៊ុន'}{' '}
            មានបើកកិច្ចប្រជុំពិភាក្សារវាងតំណាងភាគីនិយោជក នៃ {companyName} ជាមួយតំណាងកម្មករនិយោជិត / សហជីព ដើម្បីពិភាក្សា និងឯកភាពគ្នាលើសំណើសុំព្យួរកិច្ចសន្យាការងារបណ្តោះអាសន្ន អនុលោមតាមមាត្រា ៧១ នៃច្បាប់ស្តីពីការងារ។
            {isBi && (
              <span style={{ ...enStyle, display: 'block', textIndent: '36px' }}>
                On {meetingMinutesDate || formatDateDDMMYYYY(signDate)} at {meetingTime || '09:00 AM'}, at {meetingLocation || companyAddress || 'the Enterprise Meeting Room'}, a consultation meeting was held between the Employer Representatives of {companyName} and the Workers / Union Representatives to discuss and agree on temporary suspension of employment contracts pursuant to Article 71 of the Cambodian Labour Law.
              </span>
            )}
          </p>

          <div style={{ fontWeight: 700, marginBottom: '5px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>
              I. សមាសភាពចូលរួមប្រជុំ៖
              {isBi && <span style={{ ...enStyle, fontWeight: 700, marginLeft: '6px' }}>(I. Meeting Attendees)</span>}
            </span>
            {isEditMode && (
              <button
                type="button"
                className="no-print"
                onClick={() =>
                  setMeetingAttendees((prev) => [
                    ...prev,
                    { id: `att-${Date.now()}`, name: '', role: '', side: 'WORKER' },
                  ])
                }
                style={{
                  padding: '2px 8px',
                  backgroundColor: '#2563eb',
                  color: '#ffffff',
                  borderRadius: '4px',
                  fontSize: '11px',
                  fontWeight: 700,
                }}
              >
                + បន្ថែមអ្នកចូលរួម
              </button>
            )}
          </div>

          <table className="mlvt-grid-table" style={{ marginBottom: '12px' }}>
            <thead>
              <tr>
                <th style={{ width: '7%' }}>ល.រ{isBi && <div style={{ fontSize: '9px', fontWeight: 600 }}>No.</div>}</th>
                <th style={{ width: '31%' }}>គោត្តនាម និងនាម{isBi && <div style={{ fontSize: '9px', fontWeight: 600 }}>Full Name</div>}</th>
                <th style={{ width: '28%' }}>តួនាទី{isBi && <div style={{ fontSize: '9px', fontWeight: 600 }}>Position</div>}</th>
                <th style={{ width: '17%' }}>ភាគី{isBi && <div style={{ fontSize: '9px', fontWeight: 600 }}>Party</div>}</th>
                <th style={{ width: '17%' }}>ហត្ថលេខា / ស្នាមមេដៃ{isBi && <div style={{ fontSize: '9px', fontWeight: 600 }}>Signature / Thumbprint</div>}</th>
                {isEditMode && <th className="no-print" style={{ width: '5%' }}>លុប</th>}
              </tr>
            </thead>
            <tbody>
              {meetingAttendees.map((att, idx) => (
                <tr key={att.id} style={{ height: '30px' }}>
                  <td style={{ textAlign: 'center', fontWeight: 700 }}>{toKhmerDigits(idx + 1)}</td>
                  <td style={{ textAlign: 'left' }}>
                    {isEditMode ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                        <PersonAutoFillSelect
                          employees={employees}
                          valueName={att.name}
                          onSelectPerson={(emp) => {
                            setMeetingAttendees((prev) =>
                              prev.map((x) =>
                                x.id === att.id
                                  ? {
                                      ...x,
                                      name: getEmployeeDisplayNameKh(emp),
                                      role: emp.position || x.role,
                                    }
                                  : x
                              )
                            );
                          }}
                          placeholder="🔍 ជ្រើសឈ្មោះ Auto-fill..."
                        />
                        <input
                          type="text"
                          value={att.name}
                          onChange={(e) =>
                            setMeetingAttendees((prev) =>
                              prev.map((x) => (x.id === att.id ? { ...x, name: e.target.value } : x))
                            )
                          }
                          placeholder="ឬវាយឈ្មោះដោយដៃ..."
                          style={{ width: '100%', padding: '2px 4px', border: '1px solid #cbd5e1', borderRadius: '3px', fontSize: '11px' }}
                        />
                      </div>
                    ) : (
                      att.name
                    )}
                  </td>
                  <td style={{ textAlign: 'left' }}>
                    {isEditMode ? (
                      <input
                        type="text"
                        value={att.role}
                        onChange={(e) =>
                          setMeetingAttendees((prev) =>
                            prev.map((x) => (x.id === att.id ? { ...x, role: e.target.value } : x))
                          )
                        }
                        style={{ width: '100%', padding: '2px 4px', border: '1px solid #cbd5e1', borderRadius: '3px', fontSize: '11px' }}
                      />
                    ) : (
                      att.role
                    )}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    {isEditMode ? (
                      <select
                        value={att.side}
                        onChange={(e) =>
                          setMeetingAttendees((prev) =>
                            prev.map((x) =>
                              x.id === att.id
                                ? { ...x, side: e.target.value as 'EMPLOYER' | 'WORKER' }
                                : x
                            )
                          )
                        }
                        style={{ width: '100%', padding: '2px', border: '1px solid #cbd5e1', borderRadius: '3px', fontSize: '10.5px' }}
                      >
                        <option value="EMPLOYER">ភាគីនិយោជក</option>
                        <option value="WORKER">ភាគីកម្មករ/សហជីព</option>
                      </select>
                    ) : att.side === 'EMPLOYER' ? (
                      'ភាគីនិយោជក'
                    ) : (
                      'ភាគីកម្មករ/សហជីព'
                    )}
                  </td>
                  <td />
                  {isEditMode && (
                    <td className="no-print" style={{ textAlign: 'center' }}>
                      {meetingAttendees.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setMeetingAttendees((prev) => prev.filter((x) => x.id !== att.id))
                          }
                          style={{ color: '#ef4444', background: 'transparent' }}
                        >
                          ✕
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>

          <div style={{ fontWeight: 700, marginBottom: '4px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>
              II. មូលហេតុ និងលទ្ធផលនៃការព្រមព្រៀង៖
              {isBi && <span style={{ ...enStyle, fontWeight: 700, marginLeft: '6px' }}>(II. Reasons & Mutual Resolutions)</span>}
            </span>
            {isEditMode && (
              <button
                type="button"
                className="no-print"
                onClick={() => setMeetingResolutions((prev) => [...prev, 'ចំណុចព្រមព្រៀងថ្មី...'])}
                style={{
                  padding: '2px 8px',
                  backgroundColor: '#16a34a',
                  color: '#ffffff',
                  borderRadius: '4px',
                  fontSize: '11px',
                  fontWeight: 700,
                }}
              >
                + បន្ថែមចំណុចព្រមព្រៀង
              </button>
            )}
          </div>

          <p style={{ textIndent: '36px', textAlign: 'justify', margin: '0 0 8px 0' }}>
            {buildSuspensionReasonParagraph(companyName, reasonText)}
            {isBi && (
              <span style={{ ...enStyle, display: 'block', textIndent: '36px' }}>
                {buildSuspensionReasonParagraphEn(companyName, reasonCategory, reasonText)}
              </span>
            )}
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', textAlign: 'justify', marginBottom: '10px' }}>
            {effectiveResolutions.map((resText, idx) => (
              <div key={idx} style={{ display: 'flex', gap: '6px', alignItems: 'flex-start' }}>
                <span style={{ fontWeight: 700, flexShrink: 0 }}>{toKhmerDigits(idx + 1)}.</span>
                {isEditMode ? (
                  <div style={{ flex: 1, display: 'flex', gap: '4px' }}>
                    <textarea
                      rows={2}
                      value={resText}
                      onChange={(e) => {
                        const base = [...effectiveResolutions];
                        base[idx] = e.target.value;
                        setMeetingResolutions(base);
                      }}
                      style={{ flex: 1, padding: '3px 6px', border: '1px solid #3b82f6', borderRadius: '4px', fontFamily: 'inherit', fontSize: '11.5px' }}
                    />
                    {effectiveResolutions.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setMeetingResolutions(effectiveResolutions.filter((_, i) => i !== idx))
                        }
                        style={{ color: '#ef4444', background: 'transparent' }}
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ) : (
                  <div>
                    <div>{resText}</div>
                    {isBi && effectiveResolutionsEn[idx] && (
                      <div style={enStyle}>{effectiveResolutionsEn[idx]}</div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          {(isEditMode || meetingAllowanceNote) && (
            <div style={{ marginBottom: '10px' }}>
              <strong>លក្ខខណ្ឌអត្ថប្រយោជន៍បន្ថែម (ប្រសិនបើមាន)៖ </strong>
              {isEditMode ? (
                <input
                  type="text"
                  value={meetingAllowanceNote}
                  onChange={(e) => setMeetingAllowanceNote(e.target.value)}
                  placeholder="ឧ. ប្រាក់ឧបត្ថម្ភ ឬការគាំទ្រតាមបទប្បញ្ញត្តិក្រសួង (ទុកទំនេរប្រសិនបើមិនមាន)..."
                  style={{ width: '100%', marginTop: '3px', padding: '4px 8px', border: '1px solid #3b82f6', borderRadius: '4px', fontSize: '11.5px' }}
                />
              ) : (
                <span>{meetingAllowanceNote}</span>
              )}
            </div>
          )}

          <p style={{ textIndent: '36px', textAlign: 'justify', margin: '0 0 18px 0' }}>
            កិច្ចប្រជុំបានបញ្ចប់ដោយបរិយាកាសស្និទ្ធស្នាល និងឯកភាពគ្នាទាំងស្រុង។ ភាគីទាំងពីរសូមចុះហត្ថលេខា និងផ្តិតស្នាមមេដៃទុកជាភស្តុតាងតទៅ។
            {isBi && (
              <span style={{ ...enStyle, display: 'block', textIndent: '36px' }}>
                The meeting concluded in mutual understanding and full agreement. Both parties hereby affix their signatures and thumbprints as official evidence.
              </span>
            )}
          </p>

          <table className="mlvt-borderless-table">
            <tbody>
              <tr>
                <td style={{ width: '50%', textAlign: 'center' }}>
                  <div style={{ fontWeight: 700 }}>តំណាងកម្មករនិយោជិត / សហជីព</div>
                  {isBi && <div style={{ ...enStyle, fontWeight: 700 }}>Workers / Union Representative</div>}
                  <div style={{ fontSize: `${Number((bodyPx * 0.88).toFixed(2))}px`, fontStyle: 'italic', color: '#475569' }}>
                    (ហត្ថលេខា ឬស្នាមមេដៃ និងឈ្មោះ){isBi ? ' / (Signature or Thumbprint & Name)' : ''}
                  </div>
                  <div style={{ height: '48px' }} />
                  <div style={{ fontWeight: 700 }}>{unionRepName}</div>
                </td>
                <td style={{ width: '50%', textAlign: 'center' }}>
                  <div style={{ fontWeight: 700 }}>តំណាងភាគីនិយោជក</div>
                  {isBi && <div style={{ ...enStyle, fontWeight: 700 }}>Employer Representative</div>}
                  <div style={{ fontSize: `${Number((bodyPx * 0.88).toFixed(2))}px`, fontStyle: 'italic', color: '#475569' }}>
                    (ហត្ថលេខា ឈ្មោះ និងត្រាក្រុមហ៊ុន){isBi ? ' / (Signature, Name & Company Stamp)' : ''}
                  </div>
                  <div style={{ height: '48px' }} />
                  <div style={{ fontWeight: 700 }}>{signatoryName}</div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* ====================================================================
          ATTACHMENT 3: NOTICE TO WORKERS (សេចក្តីជូនដំណឹងដល់កម្មករនិយោជិត)
          ==================================================================== */}
      {showNotice && (
        <div
          className="suspension-print-sheet suspension-sheet-portrait"
          data-orientation="portrait"
          style={sheetBaseStyle}
        >
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: moulFontCss, fontSize: `${mottoTopPx}px`, fontWeight: 400, lineHeight: 1.5 }}>
              ព្រះរាជាណាចក្រកម្ពុជា
            </div>
            <div style={{ fontFamily: moulFontCss, fontSize: `${bodyPx}px`, fontWeight: 400, lineHeight: 1.5 }}>
              ជាតិ សាសនា ព្រះមហាក្សត្រ
            </div>
            {isBi && (
              <div style={{ ...enStyle, fontSize: `${Number((enPx * 0.9).toFixed(2))}px`, fontWeight: 700, letterSpacing: '0.4px' }}>
                KINGDOM OF CAMBODIA • NATION RELIGION KING
              </div>
            )}
            <KhmerOrnamentDivider />
          </div>

          <table className="mlvt-borderless-table" style={{ marginBottom: '12px' }}>
            <tbody>
              <tr>
                <td style={{ width: '70%' }}>
                  <div style={{ fontWeight: 700, fontSize: `${Number((bodyPx * 1.04).toFixed(2))}px` }}>
                    {companyName}
                  </div>
                  <div>
                    លេខ៖{' '}
                    {isEditMode ? (
                      <input
                        type="text"
                        value={noticeRefNo}
                        onChange={(e) => setNoticeRefNo(e.target.value)}
                        placeholder={`NOT-${letterNo || refNo}`}
                        style={{ width: '210px', padding: '1px 6px', border: '1px solid #3b82f6', borderRadius: '4px' }}
                      />
                    ) : (
                      noticeRefNo || `NOT-${letterNo || refNo}`
                    )}
                  </div>
                  <div>អាសយដ្ឋាន៖ {companyAddress || '---'}</div>
                </td>
                <td style={{ width: '30%', textAlign: 'right' }}>
                  {companyLogo && (
                    <img src={companyLogo} alt="Logo" style={{ height: '44px', objectFit: 'contain', display: 'inline-block' }} />
                  )}
                </td>
              </tr>
            </tbody>
          </table>

          <div style={{ textAlign: 'center', margin: '8px 0 12px 0' }}>
            <div style={{ fontFamily: moulFontCss, fontSize: `${mottoTopPx}px`, fontWeight: 400, lineHeight: 1.5 }}>
              សេចក្តីជូនដំណឹង
            </div>
            <div style={{ fontWeight: 700, marginTop: '2px' }}>
              ស្តីពីការព្យួរកិច្ចសន្យាការងារបណ្តោះអាសន្នរបស់កម្មករនិយោជិត
            </div>
            {isBi && (
              <div style={{ ...enStyle, fontWeight: 700, textTransform: 'uppercase' }}>
                OFFICIAL NOTICE ON TEMPORARY SUSPENSION OF EMPLOYMENT CONTRACTS
              </div>
            )}
          </div>

          <div style={{ fontWeight: 700, marginBottom: '8px' }}>
            ជូនចំពោះ៖ បងប្អូនកម្មករនិយោជិតទាំងអស់នៃ {companyName}
            {isBi && (
              <div style={{ ...enStyle, fontWeight: 700 }}>
                To: All Employees of {companyName}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', textAlign: 'justify', marginBottom: '20px' }}>
            <p style={{ textIndent: '36px', margin: 0 }}>
              គណៈគ្រប់គ្រងនៃ {companyName} សូមជម្រាបជូនដំណឹងដល់បងប្អូនកម្មករនិយោជិតទាំងអស់មេត្តាជ្រាបថា៖{' '}
              {buildSuspensionReasonParagraph(companyName, reasonText)}
              {isBi && (
                <span style={{ ...enStyle, display: 'block', textIndent: '36px' }}>
                  The Management of {companyName} hereby informs all employees that: {buildSuspensionReasonParagraphEn(companyName, reasonCategory, reasonText)}
                </span>
              )}
            </p>
            <p style={{ textIndent: '36px', margin: 0 }}>
              ដោយទទួលបានការពិភាក្សា និងឯកភាពគ្នាជាមួយតំណាងកម្មករនិយោជិត/សហជីព តាមកំណត់ហេតុប្រជុំចុះថ្ងៃទី{' '}
              {meetingMinutesDate || `${signParts.dayKh} ខែ ${signParts.monthKh} ឆ្នាំ ${signParts.yearKh}`}{' '}
              ក្រុមហ៊ុនសម្រេចព្យួរកិច្ចសន្យាការងារបណ្តោះអាសន្នចំពោះកម្មករនិយោជិតដែលមានឈ្មោះក្នុងបញ្ជីភ្ជាប់ ចំនួន{' '}
              {totalKh || '............'} នាក់ (ស្រី {femaleKh || '............'} នាក់) សម្រាប់រយៈពេល {durationLabel} ចាប់ពីថ្ងៃទី{' '}
              {startParts.dayKh} ខែ {startParts.monthKh} ឆ្នាំ {startParts.yearKh} រហូតដល់ថ្ងៃទី {endParts.dayKh} ខែ{' '}
              {endParts.monthKh} ឆ្នាំ {endParts.yearKh}។
              {isBi && (
                <span style={{ ...enStyle, display: 'block', textIndent: '36px' }}>
                  Following consultation and agreement with Workers / Union Representatives per the meeting minutes dated {meetingMinutesDate || formatDateDDMMYYYY(signDate)}, the Enterprise hereby suspends employment contracts for {totalCount} listed employee(s) ({femaleCount} female) for {durationEn} from {startEn} to {endEn}.
                </span>
              )}
            </p>
            {isEditMode ? (
              <textarea
                rows={4}
                value={noticeBodyExtra}
                onChange={(e) => setNoticeBodyExtra(e.target.value)}
                style={{ width: '100%', padding: '5px 8px', border: '1px solid #3b82f6', borderRadius: '4px', fontFamily: 'inherit', fontSize: '12px' }}
              />
            ) : (
              <p style={{ textIndent: '36px', margin: 0 }}>
                {noticeBodyExtra ||
                  'ក្នុងអំឡុងពេលព្យួរកិច្ចសន្យាការងារនេះ អតីតភាពការងាររបស់បងប្អូនកម្មករនិយោជិតត្រូវបានរក្សាទុកនៅដដែល ស្របតាមមាត្រា ៧១ នៃច្បាប់ស្តីពីការងារ។ បងប្អូនកម្មករនិយោជិតត្រូវត្រឡប់ចូលបំពេញការងារវិញជាធម្មតាក្រោយផុតរយៈពេលព្យួរ ឬរង់ចាំការជូនដំណឹងបន្ថែមពីផ្នែករដ្ឋបាល/ធនធានមនុស្ស។'}
                {isBi && (
                  <span style={{ ...enStyle, display: 'block', textIndent: '36px' }}>
                    During the suspension period, employees&apos; seniority remains unchanged in accordance with Article 71 of the Labour Law. Employees shall resume work normally upon completion of the suspension period or await further notice from HR/Admin.
                  </span>
                )}
              </p>
            )}
            <p style={{ textIndent: '36px', margin: 0 }}>
              អាស្រ័យហេតុនេះ សូមបងប្អូនកម្មករនិយោជិតទាំងអស់ជ្រាបជាព័ត៌មាន និងចូលរួមអនុវត្តដោយស្មារតីយោគយល់ខ្ពស់។
              {isBi && (
                <span style={{ ...enStyle, display: 'block', textIndent: '36px' }}>
                  All employees are kindly requested to take note of this notice and cooperate accordingly.
                </span>
              )}
            </p>
          </div>

          <table className="mlvt-borderless-table">
            <tbody>
              <tr>
                <td style={{ width: '52%' }}>
                  <div style={{ fontWeight: 700, textDecoration: 'underline', marginBottom: '4px' }}>
                    ចម្លងជូន៖ {isBi && <span style={{ fontWeight: 600 }}>(CC:)</span>}
                  </div>
                  <div style={{ fontSize: `${Number((bodyPx * 0.9).toFixed(2))}px` }}>
                    <div>- ក្រសួង / មន្ទីរការងារ និងបណ្តុះបណ្តាលវិជ្ជាជីវៈ{isBi ? ' (MLVT / Dept. of Labour)' : ''}</div>
                    <div>- តំណាងកម្មករនិយោជិត / សហជីព{isBi ? ' (Workers / Union Rep)' : ''}</div>
                    <div>- បិទផ្សាយលើក្ដារព័ត៌មានរោងចក្រ{isBi ? ' (Factory Notice Board)' : ''}</div>
                    <div>- ឯកសារ-កាលប្បវត្តិ{isBi ? ' (Archives)' : ''}</div>
                  </div>
                </td>
                <td style={{ width: '48%', textAlign: 'center' }}>
                  <div>
                    ធ្វើនៅ {signLocation || '........................'} ថ្ងៃទី {noticeParts.dayKh} ខែ {noticeParts.monthKh} ឆ្នាំ{' '}
                    {noticeParts.yearKh}
                  </div>
                  {isBi && (
                    <div style={enStyle}>
                      Done at {signLocation || '...'}, Date: {formatDateDDMMYYYY(noticeDate || signDate)}
                    </div>
                  )}
                  {isEditMode && (
                    <div className="no-print" style={{ marginTop: '3px' }}>
                      <input
                        type="date"
                        value={noticeDate}
                        onChange={(e) => setNoticeDate(e.target.value)}
                        style={{ padding: '2px 6px', border: '1px solid #3b82f6', borderRadius: '4px', fontSize: '11px' }}
                      />
                    </div>
                  )}
                  <div style={{ fontWeight: 700, marginTop: '4px' }}>{signatoryTitle}</div>
                  {isBi && <div style={{ ...enStyle, fontWeight: 700 }}>Company Director / Employer Representative</div>}
                  <div style={{ fontSize: `${Number((bodyPx * 0.88).toFixed(2))}px`, fontStyle: 'italic', color: '#475569' }}>
                    (ហត្ថលេខា ឈ្មោះ និងត្រាក្រុមហ៊ុន){isBi ? ' / (Signature, Name & Stamp)' : ''}
                  </div>
                  <div style={{ height: '48px' }} />
                  <div style={{ fontWeight: 700 }}>{signatoryName}</div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* ====================================================================
          ATTACHMENT 4: SUPPORTING EVIDENCE COVER SHEET & UPLOADED FILES
          ==================================================================== */}
      {showEvidence && (
        <div
          className="suspension-print-sheet suspension-sheet-portrait"
          data-orientation="portrait"
          style={sheetBaseStyle}
        >
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: moulFontCss, fontSize: `${mottoTopPx}px`, fontWeight: 400, lineHeight: 1.5 }}>
              ព្រះរាជាណាចក្រកម្ពុជា
            </div>
            <div style={{ fontFamily: moulFontCss, fontSize: `${bodyPx}px`, fontWeight: 400, lineHeight: 1.5 }}>
              ជាតិ សាសនា ព្រះមហាក្សត្រ
            </div>
            <KhmerOrnamentDivider />
            <div style={{ fontFamily: moulFontCss, fontSize: `${bodyPx}px`, fontWeight: 400, margin: '4px 0 12px 0' }}>
              បញ្ជីសង្ខេបឯកសារភស្តុតាងបញ្ជាក់ពីមូលហេតុព្យួរការងារ
              {isBi && (
                <div style={{ ...enStyle, fontWeight: 700, textTransform: 'uppercase' }}>
                  SUMMARY OF SUPPORTING EVIDENCE FOR WORK SUSPENSION
                </div>
              )}
            </div>
          </div>

          <div style={{ marginBottom: '12px' }}>
            <div>
              <strong>ឈ្មោះក្រុមហ៊ុន/សហគ្រាស {isBi ? '/ Enterprise Name' : ''}៖ </strong>
              {companyName}
            </div>
            <div>
              <strong>យោងលិខិតស្នើសុំលេខ {isBi ? '/ Ref Letter No.' : ''}៖ </strong>
              {letterNo || refNo}
            </div>
          </div>

          {isEditMode ? (
            <div style={{ marginBottom: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                <strong style={{ fontSize: '12px', color: '#1e40af' }}>ខ្លឹមសារបញ្ជីភស្តុតាង៖</strong>
                <button
                  type="button"
                  className="no-print"
                  onClick={() => setEvidenceSummary(getDefaultEvidenceSummary(reasonCategory, reasonText))}
                  style={{
                    padding: '2px 8px',
                    backgroundColor: '#eff6ff',
                    color: '#1d4ed8',
                    border: '1px solid #93c5fd',
                    borderRadius: '4px',
                    fontSize: '11px',
                    fontWeight: 700,
                  }}
                >
                  🔄 បង្កើតតាមមូលហេតុបច្ចុប្បន្ន
                </button>
              </div>
              <textarea
                rows={7}
                value={evidenceSummary || effectiveEvidenceText}
                onChange={(e) => setEvidenceSummary(e.target.value)}
                style={{ width: '100%', padding: '8px', border: '1px solid #3b82f6', borderRadius: '6px', fontFamily: 'inherit', fontSize: '12.5px' }}
              />
            </div>
          ) : (
            <div style={{ whiteSpace: 'pre-line', marginBottom: '16px', padding: '10px 14px', border: '1px solid #cbd5e1', borderRadius: '6px', backgroundColor: '#f8fafc' }}>
              {effectiveEvidenceText}
            </div>
          )}

          {/* Upload Evidence Files Box (No Print Controls + Uploaded Previews) */}
          <div
            className="no-print"
            style={{
              backgroundColor: '#f0f9ff',
              border: '1.5px dashed #0284c7',
              borderRadius: '10px',
              padding: '12px 14px',
              marginBottom: '14px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <div>
                <div style={{ fontWeight: 800, color: '#0369a1', fontSize: '13px' }}>
                  📎 ភ្ជាប់ឯកសារភស្តុតាងជាក់ស្តែង (PDF / រូបភាពលិខិតអតិថិជន / វិក្កយបត្រជួសជុល)
                </div>
                <div style={{ fontSize: '11.5px', color: '#475569' }}>
                  ទំហំអតិបរមា 3.5MB ក្នុង ១ ឯកសារ • កុំភ្លេចចុច &quot;💾 រក្សាទុក&quot; ក្រោយភ្ជាប់ឯកសាររួច!
                </div>
              </div>
              <label
                style={{
                  padding: '6px 14px',
                  backgroundColor: '#0284c7',
                  color: '#ffffff',
                  borderRadius: '7px',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                + ជ្រើស File ភ្ជាប់
                <input
                  type="file"
                  multiple
                  accept="image/*,application/pdf"
                  onChange={handleEvidenceFileUpload}
                  style={{ display: 'none' }}
                />
              </label>
            </div>
          </div>

          {evidenceFiles.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ fontWeight: 700 }}>
                ឯកសារភស្តុតាងដែលបានភ្ជាប់ ({toKhmerDigits(evidenceFiles.length)} ឯកសារ)៖
              </div>
              {evidenceFiles.map((f, idx) => {
                const isImage = f.mimeType.startsWith('image/');
                return (
                  <div
                    key={f.id}
                    style={{
                      border: '1px solid #cbd5e1',
                      borderRadius: '6px',
                      padding: '8px 10px',
                      breakInside: 'avoid',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <div style={{ fontWeight: 700 }}>
                        {toKhmerDigits(idx + 1)}. {f.title} ({f.fileName})
                      </div>
                      <div className="no-print" style={{ display: 'flex', gap: '6px' }}>
                        <a
                          href={f.dataUrl}
                          download={f.fileName}
                          style={{
                            padding: '2px 8px',
                            backgroundColor: '#eff6ff',
                            color: '#1d4ed8',
                            border: '1px solid #bfdbfe',
                            borderRadius: '4px',
                            fontSize: '11px',
                            fontWeight: 700,
                          }}
                        >
                          ⬇️ ទាញយក
                        </a>
                        <button
                          type="button"
                          onClick={() => setEvidenceFiles((prev) => prev.filter((x) => x.id !== f.id))}
                          style={{
                            padding: '2px 8px',
                            backgroundColor: '#fef2f2',
                            color: '#dc2626',
                            border: '1px solid #fecaca',
                            borderRadius: '4px',
                            fontSize: '11px',
                            fontWeight: 700,
                          }}
                        >
                          🗑️ លុប
                        </button>
                      </div>
                    </div>
                    {isImage && (
                      <div style={{ marginTop: '8px', textAlign: 'center' }}>
                        <img
                          src={f.dataUrl}
                          alt={f.title}
                          style={{ maxWidth: '100%', maxHeight: '340px', objectFit: 'contain', borderRadius: '4px', border: '1px solid #e2e8f0' }}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </>
  );
}
