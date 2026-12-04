import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  AlignmentType,
  BorderStyle,
  PageOrientation,
  VerticalAlign,
  TableLayoutType,
  convertMillimetersToTwip,
} from 'docx';
import {
  SuspensionEmployeeRow,
  toKhmerDigits,
  formatKhmerDateParts,
  computeWorkerCounts,
  DEFAULT_SUSPENSION_ATTACHMENTS,
  buildSuspensionReasonParagraph,
  buildSuspensionReasonParagraphEn,
  formatDateDDMMYYYY,
  formatDurationEn,
  translateAttachmentEn,
  MeetingAttendee,
  EvidenceFileItem,
  getDefaultMeetingResolutions,
  getDefaultMeetingResolutionsEn,
  getDefaultEvidenceSummary,
} from './suspensionUtils';

export interface SuspensionDocxData {
  refNo: string;
  letterNo?: string;
  companyName: string;
  companyAddress: string;
  enterpriseRegNo: string;
  enterpriseRegDate: string;
  meetingMinutesDate: string;
  recipientType: 'MINISTER' | 'PROVINCIAL_DEPT' | string;
  recipientTitle: string;
  provinceName?: string;
  representativeName: string;
  representativeRole: string;
  reasonText: string;
  startDate: string;
  endDate: string;
  durationLabel: string;
  attachments: string[];
  signLocation: string;
  signDate: string;
  signatoryTitle: string;
  signatoryName: string;
  unionRepTitle: string;
  unionRepName: string;
  preparerTitle: string;
  preparerName: string;
  employees: SuspensionEmployeeRow[];
  page2Orientation?: 'landscape' | 'portrait';
  fontFamilyMode?: 'siemreap' | 'battambang' | 'noto';
  fontSizePt?: number;
  langMode?: 'bilingual' | 'khmer';
  reasonCategory?: string;
  customSubject?: string;
  customIntro?: string;
  customBodyReason?: string;
  customBodyRequest?: string;
  customClosing?: string;
  // Dossier Attachments
  includeDossierPack?: boolean;
  meetingLocation?: string;
  meetingTime?: string;
  meetingAttendees?: MeetingAttendee[];
  meetingAllowanceNote?: string;
  meetingResolutions?: string[];
  noticeRefNo?: string;
  noticeDate?: string;
  noticeBodyExtra?: string;
  evidenceSummary?: string;
  evidenceFiles?: EvidenceFileItem[];
}

const FONT_MOUL = {
  name: 'Khmer OS Muol Light',
  ascii: 'Times New Roman',
  hAnsi: 'Times New Roman',
  cs: 'Khmer OS Muol Light',
};

export async function generateSuspensionDocxBlob(data: SuspensionDocxData): Promise<Blob> {
  const khBodyFontName =
    data.fontFamilyMode === 'battambang'
      ? 'Khmer OS Battambang'
      : data.fontFamilyMode === 'noto'
      ? 'Noto Sans Khmer'
      : 'Khmer OS Siemreap';

  const FONT_KH = {
    name: khBodyFontName,
    ascii: 'Times New Roman',
    hAnsi: 'Times New Roman',
    cs: khBodyFontName,
  };

  const isBi = data.langMode !== 'khmer';
  const basePt = data.fontSizePt || 10.5;
  const bodySize = Math.round((isBi ? basePt - 0.5 : basePt) * 2);
  const subSize = Math.round((basePt - 0.5) * 2);
  const smallSize = Math.round((basePt - 1) * 2);
  const enSize = Math.round((basePt - 1.5) * 2); // 9pt English subtext
  const mottoTopSize = Math.round((basePt + 1) * 2);
  const mottoSubSize = Math.round(basePt * 2);
  const FONT_EN = { name: 'Times New Roman', ascii: 'Times New Roman', hAnsi: 'Times New Roman', cs: 'Times New Roman' };
  const enRun = (text: string, bold = false) =>
    new TextRun({ text, size: enSize, font: FONT_EN, color: '334155', bold });
  const startEn = formatDateDDMMYYYY(data.startDate);
  const endEn = formatDateDDMMYYYY(data.endDate);
  const durationEn = formatDurationEn(data.startDate, data.endDate);
  const counts = computeWorkerCounts(data.employees);
  const totalKh = toKhmerDigits(counts.totalWorkers || 0);
  const femaleKh = toKhmerDigits(counts.femaleWorkers || 0);
  const maleKh = toKhmerDigits(counts.maleWorkers || 0);

  const startParts = formatKhmerDateParts(data.startDate);
  const endParts = formatKhmerDateParts(data.endDate);
  const signParts = formatKhmerDateParts(data.signDate);

  const noBorder = {
    top: { style: BorderStyle.NONE, size: 0, color: 'auto' },
    bottom: { style: BorderStyle.NONE, size: 0, color: 'auto' },
    left: { style: BorderStyle.NONE, size: 0, color: 'auto' },
    right: { style: BorderStyle.NONE, size: 0, color: 'auto' },
  };

  const cellBorder = {
    top: { style: BorderStyle.SINGLE, size: 6, color: '1E293B' },
    bottom: { style: BorderStyle.SINGLE, size: 6, color: '1E293B' },
    left: { style: BorderStyle.SINGLE, size: 6, color: '1E293B' },
    right: { style: BorderStyle.SINGLE, size: 6, color: '1E293B' },
  };

  const recipientFull =
    data.recipientType === 'PROVINCIAL_DEPT'
      ? `លោកប្រធានមន្ទីរការងារ និងបណ្តុះបណ្តាលវិជ្ជាជីវៈ រាជធានី/ខេត្ត ${data.provinceName || '.............................'}`
      : data.recipientTitle || 'ឯកឧត្តមរដ្ឋមន្ត្រីក្រសួងការងារ និងបណ្តុះបណ្តាលវិជ្ជាជីវៈ';

  const recipientShort =
    data.recipientType === 'PROVINCIAL_DEPT' ? 'លោកប្រធានមន្ទីរ' : 'ឯកឧត្តមរដ្ឋមន្ត្រី';

  const subjectLine =
    data.customSubject?.trim() ||
    `សំណើសុំព្យួរកិច្ចសន្យាការងាររបស់កម្មករនិយោជិតចំនួន ${totalKh} នាក់ (ស្រី ${femaleKh} នាក់)។`;

  const introParagraph =
    data.customIntro?.trim() ||
    `សេចក្តីដូចមានចែងក្នុងកម្មវត្ថុ និងយោងខាងលើ ខ្ញុំបាទ/នាងខ្ញុំឈ្មោះ ${
      data.representativeName || '............................................'
    } តួនាទីជា ${
      data.representativeRole || '............................................'
    } តំណាងឱ្យ ${data.companyName || '[ឈ្មោះក្រុមហ៊ុន/សហគ្រាស]'} ដែលមានទីតាំងស្ថិតនៅ ${
      data.companyAddress || '....................................................................................................................'
    } សូមគោរពជម្រាបជូន ${recipientShort} មេត្តាជ្រាបថា៖`;

  const reasonParagraph =
    data.customBodyReason?.trim() ||
    buildSuspensionReasonParagraph(data.companyName, data.reasonText);

  const requestParagraph =
    data.customBodyRequest?.trim() ||
    `អាស្រ័យហេតុនេះ សូម ${recipientShort} មេត្តាពិនិត្យ និងអនុញ្ញាតឱ្យក្រុមហ៊ុនព្យួរកិច្ចសន្យាការងាររបស់កម្មករនិយោជិតចំនួន ${totalKh} នាក់ (ស្រី ${femaleKh} នាក់) សម្រាប់រយៈពេល ${
      data.durationLabel || '............ ខែ/ថ្ងៃ'
    } (មិនលើសពី ២ ខែ) ចាប់ពីថ្ងៃទី ${startParts.dayKh} ខែ ${startParts.monthKh} ឆ្នាំ ${startParts.yearKh} រហូតដល់ថ្ងៃទី ${endParts.dayKh} ខែ ${endParts.monthKh} ឆ្នាំ ${endParts.yearKh} ដោយរក្សាទុកអតីតភាពការងាររបស់កម្មករនិយោជិតនៅដដែល និងអនុវត្តតាមលក្ខខណ្ឌច្បាប់ស្តីពីការងារ (ដូចមានបញ្ជីឈ្មោះភ្ជាប់មកជាមួយ)។`;

  const closingParagraph =
    data.customClosing?.trim() ||
    `សូម ${recipientShort} មេត្តាពិនិត្យ និងសម្រេចដោយសេចក្តីអនុគ្រោះ។`;

  const attachments =
    data.attachments && data.attachments.length > 0
      ? data.attachments
      : DEFAULT_SUSPENSION_ATTACHMENTS;

  // =========================================================================
  // SECTION 1: PAGE 1 - OFFICIAL LETTER TO MLVT (A4 PORTRAIT, FIT 1 PAGE)
  // =========================================================================
  const page1Children: (Paragraph | Table)[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 20 },
      children: [
        new TextRun({
          text: 'ព្រះរាជាណាចក្រកម្ពុជា',
          bold: false,
          size: mottoTopSize,
          font: FONT_MOUL,
          color: '0F172A',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: isBi ? 10 : 20 },
      children: [
        new TextRun({
          text: 'ជាតិ សាសនា ព្រះមហាក្សត្រ',
          bold: false,
          size: mottoSubSize,
          font: FONT_MOUL,
          color: '0F172A',
        }),
      ],
    }),
    ...(isBi
      ? [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 10 },
            children: [enRun('KINGDOM OF CAMBODIA • NATION RELIGION KING', true)],
          }),
        ]
      : []),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: isBi ? 90 : 140 },
      children: [
        new TextRun({
          text: '─────── ❖ ───────',
          size: 18,
          color: '1E293B',
        }),
      ],
    }),

    // Company & Ref Header Table (2 columns, borderless)
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: noBorder,
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 65, type: WidthType.PERCENTAGE },
              borders: noBorder,
              children: [
                new Paragraph({
                  spacing: { after: 30 },
                  children: [
                    new TextRun({
                      text: data.companyName || '[ឈ្មោះក្រុមហ៊ុន / សហគ្រាស]',
                      bold: true,
                      size: bodySize,
                      font: FONT_KH,
                    }),
                  ],
                }),
                new Paragraph({
                  spacing: { after: 30 },
                  children: [
                    new TextRun({
                      text: `លេខ៖ ${data.letterNo || data.refNo || '........................................'}`,
                      size: bodySize,
                      font: FONT_KH,
                    }),
                  ],
                }),
                new Paragraph({
                  spacing: { after: 60 },
                  children: [
                    new TextRun({
                      text: `អាសយដ្ឋាន៖ ${data.companyAddress || '.....................................................'}`,
                      size: bodySize,
                      font: FONT_KH,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 35, type: WidthType.PERCENTAGE },
              borders: noBorder,
              children: [new Paragraph({ text: '' })],
            }),
          ],
        }),
      ],
    }),

    // Recipient
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 80, after: 30 },
      children: [
        new TextRun({
          text: 'សូមគោរពជូន',
          bold: false,
          size: mottoSubSize,
          font: FONT_MOUL,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: isBi ? 90 : 140 },
      children: [
        new TextRun({
          text: recipientFull,
          bold: false,
          size: mottoSubSize,
          font: FONT_MOUL,
        }),
        ...(isBi
          ? [
              new TextRun({ text: '\n', size: enSize }),
              enRun(
                data.recipientType === 'PROVINCIAL_DEPT'
                  ? `Respectfully Submitted To: Director of Dept. of Labour & Vocational Training, ${data.provinceName || 'Province'}`
                  : 'Respectfully Submitted To: H.E. Minister of Labour and Vocational Training',
                true
              ),
            ]
          : []),
      ],
    }),

    // Subject & References Table (កម្មវត្ថុ៖ & យោង៖)
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: noBorder,
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 14, type: WidthType.PERCENTAGE },
              verticalAlign: VerticalAlign.TOP,
              borders: noBorder,
              children: [
                new Paragraph({
                  spacing: { after: 60 },
                  children: [
                    new TextRun({ text: 'កម្មវត្ថុ៖', bold: true, size: bodySize, font: FONT_KH }),
                    ...(isBi ? [new TextRun({ text: '\n' }), enRun('Subject:', true)] : []),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 86, type: WidthType.PERCENTAGE },
              verticalAlign: VerticalAlign.TOP,
              borders: noBorder,
              children: [
                new Paragraph({
                  spacing: { after: 60 },
                  children: [
                    new TextRun({ text: subjectLine, bold: true, size: bodySize, font: FONT_KH }),
                    ...(isBi
                      ? [
                          new TextRun({ text: '\n' }),
                          enRun(
                            `Request for Temporary Suspension of Employment Contracts for ${counts.totalWorkers} Employee(s) (${counts.femaleWorkers} Female).`,
                            true
                          ),
                        ]
                      : []),
                  ],
                }),
              ],
            }),
          ],
        }),
        new TableRow({
          children: [
            new TableCell({
              width: { size: 14, type: WidthType.PERCENTAGE },
              verticalAlign: VerticalAlign.TOP,
              borders: noBorder,
              children: [
                new Paragraph({
                  children: [
                    new TextRun({ text: 'យោង៖', bold: true, size: bodySize, font: FONT_KH }),
                    ...(isBi ? [new TextRun({ text: '\n' }), enRun('Ref:', true)] : []),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 86, type: WidthType.PERCENTAGE },
              verticalAlign: VerticalAlign.TOP,
              borders: noBorder,
              children: [
                new Paragraph({
                  spacing: { after: 20 },
                  children: [
                    new TextRun({
                      text: '- ច្បាប់ស្តីពីការងារ ត្រង់មាត្រា ៧១ និងបទប្បញ្ញត្តិពាក់ព័ន្ធជាធរមាន',
                      size: bodySize,
                      font: FONT_KH,
                    }),
                    ...(isBi
                      ? [new TextRun({ text: '\n' }), enRun('- Article 71 of the Cambodian Labour Law and applicable regulations')]
                      : []),
                  ],
                }),
                new Paragraph({
                  spacing: { after: 20 },
                  children: [
                    new TextRun({
                      text: `- លិខិតចុះបញ្ជីការសហគ្រាស លេខ ${data.enterpriseRegNo || '.............................'} ចុះថ្ងៃទី ${data.enterpriseRegDate || '....... ខែ ............ ឆ្នាំ ២០......'}`,
                      size: bodySize,
                      font: FONT_KH,
                    }),
                    ...(isBi
                      ? [
                          new TextRun({ text: '\n' }),
                          enRun(`- Enterprise Registration No. ${data.enterpriseRegNo || '........'} dated ${data.enterpriseRegDate || '........'}`),
                        ]
                      : []),
                  ],
                }),
                new Paragraph({
                  spacing: { after: 90 },
                  children: [
                    new TextRun({
                      text: `- កំណត់ហេតុប្រជុំពិភាក្សាជាមួយតំណាងកម្មករនិយោជិត/សហជីព ចុះថ្ងៃទី ${data.meetingMinutesDate || '....... ខែ ............ ឆ្នាំ ២០......'}`,
                      size: bodySize,
                      font: FONT_KH,
                    }),
                    ...(isBi
                      ? [
                          new TextRun({ text: '\n' }),
                          enRun(`- Minutes of Consultation Meeting with Workers / Union Representatives dated ${data.meetingMinutesDate || '........'}`),
                        ]
                      : []),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    }),

    // Body Paragraphs
    new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      indent: { firstLine: 560 },
      spacing: { after: isBi ? 70 : 120, line: isBi ? 300 : 340 },
      children: [
        new TextRun({ text: introParagraph, size: bodySize, font: FONT_KH }),
        ...(isBi
          ? [
              new TextRun({ text: '\n' }),
              enRun(
                `With reference to the subject and documents above, I, ${data.representativeName || '........'}, ${data.representativeRole || 'Representative'} on behalf of ${data.companyName} located at ${data.companyAddress || '........'}, respectfully inform ${data.recipientType === 'PROVINCIAL_DEPT' ? 'the Director' : 'Your Excellency'} that:`
              ),
            ]
          : []),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      indent: { firstLine: 560 },
      spacing: { after: isBi ? 70 : 120, line: isBi ? 300 : 340 },
      children: [
        new TextRun({ text: reasonParagraph, size: bodySize, font: FONT_KH }),
        ...(isBi
          ? [
              new TextRun({ text: '\n' }),
              enRun(buildSuspensionReasonParagraphEn(data.companyName, data.reasonCategory, data.reasonText)),
            ]
          : []),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      indent: { firstLine: 560 },
      spacing: { after: isBi ? 70 : 120, line: isBi ? 300 : 340 },
      children: [
        new TextRun({ text: requestParagraph, size: bodySize, font: FONT_KH }),
        ...(isBi
          ? [
              new TextRun({ text: '\n' }),
              enRun(
                `Therefore, I kindly request ${data.recipientType === 'PROVINCIAL_DEPT' ? 'the Director' : 'Your Excellency'} to review and approve the temporary suspension of employment contracts for ${counts.totalWorkers} employee(s) (${counts.femaleWorkers} female) for ${durationEn} (not exceeding 2 months), from ${startEn} to ${endEn}, while maintaining employees' seniority in compliance with the Labour Law (as per the attached list).`
              ),
            ]
          : []),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      indent: { firstLine: 560 },
      spacing: { after: isBi ? 140 : 240, line: isBi ? 300 : 340 },
      children: [
        new TextRun({ text: closingParagraph, size: bodySize, font: FONT_KH }),
        ...(isBi
          ? [
              new TextRun({ text: '\n' }),
              enRun(
                `Please accept, ${data.recipientType === 'PROVINCIAL_DEPT' ? 'Mr./Ms. Director' : 'Your Excellency'}, my highest consideration and kind approval.`
              ),
            ]
          : []),
      ],
    }),

    // Attachments & Employer Signature Table
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: noBorder,
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 52, type: WidthType.PERCENTAGE },
              verticalAlign: VerticalAlign.TOP,
              borders: noBorder,
              children: [
                new Paragraph({
                  spacing: { after: 40 },
                  children: [
                    new TextRun({
                      text: `ឯកសារភ្ជាប់${isBi ? ' / Attachments' : ''}៖`,
                      bold: true,
                      underline: {},
                      size: subSize,
                      font: FONT_KH,
                    }),
                  ],
                }),
                ...attachments.map(
                  (att) =>
                    new Paragraph({
                      spacing: { after: 20 },
                      children: [
                        new TextRun({
                          text: `- ${att}${isBi ? ` (${translateAttachmentEn(att)})` : ''}`,
                          size: smallSize,
                          font: FONT_KH,
                        }),
                      ],
                    })
                ),
              ],
            }),
            new TableCell({
              width: { size: 48, type: WidthType.PERCENTAGE },
              verticalAlign: VerticalAlign.TOP,
              borders: noBorder,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 40 },
                  children: [
                    new TextRun({
                      text: `ធ្វើនៅ ${data.signLocation || '........................'} ថ្ងៃទី ${signParts.dayKh} ខែ ${signParts.monthKh} ឆ្នាំ ${signParts.yearKh}`,
                      size: subSize,
                      font: FONT_KH,
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 20 },
                  children: [
                    new TextRun({
                      text: data.signatoryTitle || 'នាយកក្រុមហ៊ុន / តំណាងនិយោជក',
                      bold: true,
                      size: bodySize,
                      font: FONT_KH,
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 720 },
                  children: [
                    new TextRun({
                      text: '(ហត្ថលេខា ឈ្មោះ និងត្រាក្រុមហ៊ុន)',
                      italics: true,
                      size: smallSize,
                      font: FONT_KH,
                    }),
                  ],
                }),
                ...(data.signatoryName
                  ? [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [
                          new TextRun({
                            text: data.signatoryName,
                            bold: true,
                            size: 20,
                            font: FONT_KH,
                          }),
                        ],
                      }),
                    ]
                  : []),
              ],
            }),
          ],
        }),
      ],
    }),
  ];

  // =========================================================================
  // SECTION 2: PAGE 2+ - EMPLOYEE LIST TABLE (11 COLUMNS, LANDSCAPE BY DEFAULT)
  // =========================================================================
  const headers = isBi
    ? [
        'ល.រ\nNo.',
        'គោត្តនាម និងនាម\nFull Name',
        'ភេទ\nSex',
        'ថ្ងៃខែឆ្នាំកំណើត\nDOB',
        'លេខអត្តសញ្ញាណប័ណ្ណ/លិខិតឆ្លងដែន\nID / Passport',
        'លេខបណ្ណ ប.ស.ស.\nNSSF No.',
        'លេខអត្តសញ្ញាណការងារ\nWork ID',
        'តួនាទី / ផ្នែក\nPosition / Dept',
        'ថ្ងៃខែឆ្នាំចូលធ្វើការ\nStart Date',
        'រយៈពេលព្យួរ\nDuration',
        'ស្នាមមេដៃ/ហត្ថលេខា\nSign / Thumb',
      ]
    : [
        'ល.រ',
        'គោត្តនាម និងនាម',
        'ភេទ',
        'ថ្ងៃខែឆ្នាំ\nកំណើត',
        'លេខអត្តសញ្ញាណប័ណ្ណ\nឬលិខិតឆ្លងដែន',
        'លេខបណ្ណ ប.ស.ស.',
        'លេខអត្តសញ្ញាណ\nការងារ',
        'តួនាទី / ផ្នែក',
        'ថ្ងៃខែឆ្នាំ\nចូលធ្វើការ',
        'រយៈពេលព្យួរ\n(ចំនួនថ្ងៃ/ខែ)',
        'ស្នាមមេដៃ\nឬហត្ថលេខា',
      ];

  // Column widths in percentages summing to 100
  const colWidths = [4, 15, 5, 8, 13, 10, 9, 13, 8, 8, 7];

  const makeHeaderCell = (text: string, idx: number) =>
    new TableCell({
      width: { size: colWidths[idx], type: WidthType.PERCENTAGE },
      borders: cellBorder,
      verticalAlign: VerticalAlign.CENTER,
      shading: { fill: 'F1F5F9' },
      margins: { top: 60, bottom: 60, left: 50, right: 50 },
      children: text.split('\n').map(
        (line) =>
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: line,
                bold: true,
                size: 18,
                font: FONT_KH,
                color: '0F172A',
              }),
            ],
          })
      ),
    });

  const makeDataCell = (text: string, idx: number, align: (typeof AlignmentType)[keyof typeof AlignmentType] = AlignmentType.CENTER) =>
    new TableCell({
      width: { size: colWidths[idx], type: WidthType.PERCENTAGE },
      borders: cellBorder,
      verticalAlign: VerticalAlign.CENTER,
      margins: { top: 60, bottom: 60, left: 55, right: 55 },
      children: [
        new Paragraph({
          alignment: align,
          children: [
            new TextRun({
              text: text || '',
              size: 18,
              font: FONT_KH,
              color: '0F172A',
            }),
          ],
        }),
      ],
    });

  // Pad rows up to at least 10 rows like official template if fewer
  const rowsToRender: SuspensionEmployeeRow[] = [...data.employees];
  while (rowsToRender.length < 10) {
    rowsToRender.push({
      rowId: `empty-${rowsToRender.length}`,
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

  const tableRows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      children: headers.map((h, i) => makeHeaderCell(h, i)),
    }),
    ...rowsToRender.map(
      (r, idx) =>
        new TableRow({
          cantSplit: true,
          height: { value: 420, rule: 'atLeast' },
          children: [
            makeDataCell(toKhmerDigits(idx + 1), 0, AlignmentType.CENTER),
            makeDataCell(r.fullName, 1, AlignmentType.LEFT),
            makeDataCell(r.gender, 2, AlignmentType.CENTER),
            makeDataCell(r.dob, 3, AlignmentType.CENTER),
            makeDataCell(r.nationalId, 4, AlignmentType.CENTER),
            makeDataCell(r.nssfNo, 5, AlignmentType.CENTER),
            makeDataCell(r.workBookNo || r.employeeId, 6, AlignmentType.CENTER),
            makeDataCell(r.positionDept, 7, AlignmentType.LEFT),
            makeDataCell(r.hireDate, 8, AlignmentType.CENTER),
            makeDataCell(r.duration, 9, AlignmentType.CENTER),
            makeDataCell(r.note, 10, AlignmentType.CENTER),
          ],
        })
    ),
    // Summary row: សរុបរួម
    new TableRow({
      cantSplit: true,
      children: [
        new TableCell({
          columnSpan: 2,
          borders: cellBorder,
          verticalAlign: VerticalAlign.CENTER,
          shading: { fill: 'F8FAFC' },
          margins: { top: 70, bottom: 70, left: 60, right: 60 },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({ text: 'សរុបរួម', bold: true, size: 19, font: FONT_KH }),
              ],
            }),
          ],
        }),
        new TableCell({
          columnSpan: 9,
          borders: cellBorder,
          verticalAlign: VerticalAlign.CENTER,
          shading: { fill: 'F8FAFC' },
          margins: { top: 70, bottom: 70, left: 100, right: 60 },
          children: [
            new Paragraph({
              alignment: AlignmentType.LEFT,
              children: [
                new TextRun({
                  text: `កម្មករនិយោជិតសរុបចំនួន៖ ${totalKh} នាក់   (ស្រីចំនួន៖ ${femaleKh} នាក់ / ប្រុសចំនួន៖ ${maleKh} នាក់)`,
                  bold: true,
                  size: 19,
                  font: FONT_KH,
                }),
              ],
            }),
          ],
        }),
      ],
    }),
  ];

  const page2Children: (Paragraph | Table)[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 20 },
      children: [
        new TextRun({
          text: 'ព្រះរាជាណាចក្រកម្ពុជា',
          bold: false,
          size: 22,
          font: FONT_MOUL,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: 'ជាតិ សាសនា ព្រះមហាក្សត្រ',
          bold: false,
          size: 20,
          font: FONT_MOUL,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 80 },
      children: [
        new TextRun({
          text: 'បញ្ជីឈ្មោះកម្មករនិយោជិតស្នើសុំព្យួរកិច្ចសន្យាការងារ',
          bold: false,
          size: 22,
          font: FONT_MOUL,
        }),
        ...(isBi
          ? [
              new TextRun({ text: '\n' }),
              enRun('LIST OF EMPLOYEES PROPOSED FOR WORK CONTRACT SUSPENSION', true),
            ]
          : []),
      ],
    }),

    // Company & Suspension Period metadata bar
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: noBorder,
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 55, type: WidthType.PERCENTAGE },
              borders: noBorder,
              children: [
                new Paragraph({
                  spacing: { after: 60 },
                  children: [
                    new TextRun({
                      text: `ឈ្មោះក្រុមហ៊ុន/សហគ្រាស៖ ${data.companyName || '............................................................'}`,
                      bold: true,
                      size: 18,
                      font: FONT_KH,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 45, type: WidthType.PERCENTAGE },
              borders: noBorder,
              children: [
                new Paragraph({
                  alignment: AlignmentType.RIGHT,
                  spacing: { after: 60 },
                  children: [
                    new TextRun({
                      text: `រយៈពេលព្យួរ៖ ចាប់ពីថ្ងៃទី ${startParts.shortDateKh} ដល់ថ្ងៃទី ${endParts.shortDateKh}`,
                      bold: true,
                      size: 18,
                      font: FONT_KH,
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    }),

    // 11-column Employee Table
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      rows: tableRows,
    }),

    new Paragraph({ text: '', spacing: { after: 140 } }),

    // 3-Column Signature Block
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: noBorder,
      rows: [
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: 33, type: WidthType.PERCENTAGE },
              borders: noBorder,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [new TextRun({ text: 'បានឃើញ និងឯកភាព', bold: true, size: 18, font: FONT_KH })],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: data.unionRepTitle || 'តំណាងកម្មករនិយោជិត / សហជីព',
                      bold: true,
                      size: 18,
                      font: FONT_KH,
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 620 },
                  children: [
                    new TextRun({
                      text: '(ហត្ថលេខា ឬស្នាមមេដៃ និងឈ្មោះ)',
                      italics: true,
                      size: 16,
                      font: FONT_KH,
                    }),
                  ],
                }),
                ...(data.unionRepName
                  ? [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [new TextRun({ text: data.unionRepName, bold: true, size: 18, font: FONT_KH })],
                      }),
                    ]
                  : []),
              ],
            }),
            new TableCell({
              width: { size: 33, type: WidthType.PERCENTAGE },
              borders: noBorder,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [new TextRun({ text: 'អ្នករៀបចំបញ្ជី', bold: true, size: 18, font: FONT_KH })],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: data.preparerTitle || 'ប្រធានផ្នែករដ្ឋបាល / ធនធានមនុស្ស',
                      bold: true,
                      size: 18,
                      font: FONT_KH,
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 620 },
                  children: [
                    new TextRun({
                      text: '(ហត្ថលេខា និងឈ្មោះ)',
                      italics: true,
                      size: 16,
                      font: FONT_KH,
                    }),
                  ],
                }),
                ...(data.preparerName
                  ? [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [new TextRun({ text: data.preparerName, bold: true, size: 18, font: FONT_KH })],
                      }),
                    ]
                  : []),
              ],
            }),
            new TableCell({
              width: { size: 34, type: WidthType.PERCENTAGE },
              borders: noBorder,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: `ធ្វើនៅ ${data.signLocation || '......................'} ថ្ងៃទី ${signParts.dayKh} ខែ ${signParts.monthKh} ឆ្នាំ ${signParts.yearKh}`,
                      size: 17,
                      font: FONT_KH,
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: data.signatoryTitle || 'នាយកក្រុមហ៊ុន / តំណាងនិយោជក',
                      bold: true,
                      size: 18,
                      font: FONT_KH,
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 620 },
                  children: [
                    new TextRun({
                      text: '(ហត្ថលេខា ឈ្មោះ និងត្រាក្រុមហ៊ុន)',
                      italics: true,
                      size: 16,
                      font: FONT_KH,
                    }),
                  ],
                }),
                ...(data.signatoryName
                  ? [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [new TextRun({ text: data.signatoryName, bold: true, size: 18, font: FONT_KH })],
                      }),
                    ]
                  : []),
              ],
            }),
          ],
        }),
      ],
    }),
  ];

  const isLandscape = data.page2Orientation !== 'portrait';

  const portraitSectionProps = {
    page: {
      size: {
        width: convertMillimetersToTwip(210),
        height: convertMillimetersToTwip(297),
        orientation: PageOrientation.PORTRAIT,
      },
      margin: {
        top: convertMillimetersToTwip(12),
        bottom: convertMillimetersToTwip(12),
        left: convertMillimetersToTwip(16),
        right: convertMillimetersToTwip(16),
      },
    },
  };

  const sections: Array<{ properties: any; children: (Paragraph | Table)[] }> = [
    {
      properties: portraitSectionProps,
      children: page1Children,
    },
    {
      properties: {
        page: {
          size: {
            width: convertMillimetersToTwip(210),
            height: convertMillimetersToTwip(297),
            orientation: isLandscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
          },
          margin: {
            top: convertMillimetersToTwip(10),
            bottom: convertMillimetersToTwip(10),
            left: convertMillimetersToTwip(10),
            right: convertMillimetersToTwip(10),
          },
        },
      },
      children: page2Children,
    },
  ];

  // =========================================================================
  // DOSSIER ATTACHMENT 2: MEETING MINUTES (កំណត់ហេតុប្រជុំព្រមព្រៀង)
  // =========================================================================
  if (data.includeDossierPack !== false) {
    const attendees: MeetingAttendee[] =
      data.meetingAttendees && data.meetingAttendees.length > 0
        ? data.meetingAttendees
        : [
            {
              id: 'att-1',
              name: data.representativeName || 'តំណាងនិយោជក',
              role: data.representativeRole || 'នាយករដ្ឋបាល / ធនធានមនុស្ស',
              side: 'EMPLOYER',
            },
            {
              id: 'att-2',
              name: data.preparerName || 'ប្រធានផ្នែកធនធានមនុស្ស',
              role: data.preparerTitle || 'ប្រធានផ្នែករដ្ឋបាល / ធនធានមនុស្ស',
              side: 'EMPLOYER',
            },
            {
              id: 'att-3',
              name: data.unionRepName || 'តំណាងកម្មករនិយោជិត / សហជីព',
              role: data.unionRepTitle || 'តំណាងកម្មករនិយោជិត / សហជីព',
              side: 'WORKER',
            },
          ];

    const resolutions =
      data.meetingResolutions && data.meetingResolutions.length > 0
        ? data.meetingResolutions
        : getDefaultMeetingResolutions({
            totalKh,
            femaleKh,
            durationLabel: data.durationLabel || '............ ខែ/ថ្ងៃ',
            startStr: `${startParts.dayKh} ខែ ${startParts.monthKh} ឆ្នាំ ${startParts.yearKh}`,
            endStr: `${endParts.dayKh} ខែ ${endParts.monthKh} ឆ្នាំ ${endParts.yearKh}`,
          });

    const resolutionsEn = getDefaultMeetingResolutionsEn({
      total: counts.totalWorkers,
      female: counts.femaleWorkers,
      durationEn,
      startEn,
      endEn,
    });

    const attendeeRows: TableRow[] = [
      new TableRow({
        tableHeader: true,
        children: (isBi
          ? [
              'ល.រ\nNo.',
              'គោត្តនាម និងនាម\nFull Name',
              'តួនាទី\nPosition',
              'ភាគី\nParty',
              'ហត្ថលេខា/ស្នាមមេដៃ\nSign / Thumb',
            ]
          : ['ល.រ', 'គោត្តនាម និងនាម', 'តួនាទី / តំណាងភាគី', 'ភាគី', 'ហត្ថលេខា/ស្នាមមេដៃ']
        ).map(
          (h, idx) =>
            new TableCell({
              width: { size: [8, 30, 30, 15, 17][idx], type: WidthType.PERCENTAGE },
              borders: cellBorder,
              shading: { fill: 'F1F5F9' },
              margins: { top: 60, bottom: 60, left: 60, right: 60 },
              children: h.split('\n').map(
                (line, lIdx) =>
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      new TextRun({
                        text: line,
                        bold: true,
                        size: lIdx === 0 ? smallSize : enSize,
                        font: lIdx === 0 ? FONT_KH : FONT_EN,
                      }),
                    ],
                  })
              ),
            })
        ),
      }),
      ...attendees.map(
        (att, idx) =>
          new TableRow({
            cantSplit: true,
            height: { value: 420, rule: 'atLeast' },
            children: [
              toKhmerDigits(idx + 1),
              att.name,
              att.role,
              att.side === 'EMPLOYER' ? 'ភាគីនិយោជក' : 'ភាគីកម្មករ/សហជីព',
              '',
            ].map(
              (val, cIdx) =>
                new TableCell({
                  width: { size: [8, 30, 30, 15, 17][cIdx], type: WidthType.PERCENTAGE },
                  borders: cellBorder,
                  verticalAlign: VerticalAlign.CENTER,
                  margins: { top: 60, bottom: 60, left: 60, right: 60 },
                  children: [
                    new Paragraph({
                      alignment: cIdx === 0 || cIdx >= 3 ? AlignmentType.CENTER : AlignmentType.LEFT,
                      children: [new TextRun({ text: val, size: smallSize, font: FONT_KH })],
                    }),
                  ],
                })
            ),
          })
      ),
    ];

    const page3Children: (Paragraph | Table)[] = [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 20 },
        children: [new TextRun({ text: 'ព្រះរាជាណាចក្រកម្ពុជា', size: mottoTopSize, font: FONT_MOUL })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 20 },
        children: [new TextRun({ text: 'ជាតិ សាសនា ព្រះមហាក្សត្រ', size: mottoSubSize, font: FONT_MOUL })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 100 },
        children: [new TextRun({ text: '─────── ❖ ───────', size: 18 })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: isBi ? 80 : 120 },
        children: [
          new TextRun({
            text: 'កំណត់ហេតុប្រជុំពិភាក្សា និងព្រមព្រៀងស្តីពីការព្យួរកិច្ចសន្យាការងារ',
            size: mottoSubSize,
            font: FONT_MOUL,
          }),
          ...(isBi
            ? [
                new TextRun({ text: '\n' }),
                enRun('MINUTES OF CONSULTATION & AGREEMENT MEETING ON EMPLOYMENT SUSPENSION', true),
              ]
            : []),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: { firstLine: 560 },
        spacing: { after: 80, line: isBi ? 300 : 340 },
        children: [
          new TextRun({
            text: `នៅថ្ងៃទី ${data.meetingMinutesDate || `${signParts.dayKh} ខែ ${signParts.monthKh} ឆ្នាំ ${signParts.yearKh}`} វេលាម៉ោង ${
              data.meetingTime || '០៩:០០ ព្រឹក'
            } នៅ ${
              data.meetingLocation || data.companyAddress || 'បន្ទប់ប្រជុំរបស់ក្រុមហ៊ុន'
            } មានបើកកិច្ចប្រជុំពិភាក្សារវាងតំណាងភាគីនិយោជក នៃ ${
              data.companyName
            } ជាមួយតំណាងកម្មករនិយោជិត / សហជីព ដើម្បីពិភាក្សា និងឯកភាពគ្នាលើសំណើសុំព្យួរកិច្ចសន្យាការងារបណ្តោះអាសន្ន អនុលោមតាមមាត្រា ៧១ នៃច្បាប់ស្តីពីការងារ។`,
            size: bodySize,
            font: FONT_KH,
          }),
          ...(isBi
            ? [
                new TextRun({ text: '\n' }),
                enRun(
                  `On ${data.meetingMinutesDate || formatDateDDMMYYYY(data.signDate)} at ${data.meetingTime || '09:00 AM'}, at ${data.meetingLocation || data.companyAddress || 'Enterprise Meeting Room'}, a consultation meeting was held between the Employer Representatives of ${data.companyName} and Workers/Union Representatives to agree on temporary suspension of employment contracts pursuant to Article 71 of the Cambodian Labour Law.`
                ),
              ]
            : []),
        ],
      }),
      new Paragraph({
        spacing: { before: 40, after: 40 },
        children: [
          new TextRun({ text: 'I. សមាសភាពចូលរួមប្រជុំ៖', bold: true, size: bodySize, font: FONT_KH }),
          ...(isBi ? [enRun('  (I. Meeting Attendees)', true)] : []),
        ],
      }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        layout: TableLayoutType.FIXED,
        rows: attendeeRows,
      }),
      new Paragraph({
        spacing: { before: 100, after: 40 },
        children: [
          new TextRun({ text: 'II. មូលហេតុ និងលទ្ធផលនៃការព្រមព្រៀង៖', bold: true, size: bodySize, font: FONT_KH }),
          ...(isBi ? [enRun('  (II. Reasons & Mutual Resolutions)', true)] : []),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: { firstLine: 560 },
        spacing: { after: 70, line: isBi ? 300 : 340 },
        children: [
          new TextRun({
            text: buildSuspensionReasonParagraph(data.companyName, data.reasonText),
            size: bodySize,
            font: FONT_KH,
          }),
          ...(isBi
            ? [
                new TextRun({ text: '\n' }),
                enRun(buildSuspensionReasonParagraphEn(data.companyName, data.reasonCategory, data.reasonText)),
              ]
            : []),
        ],
      }),
      ...resolutions.map(
        (resText, rIdx) =>
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { after: 60, line: isBi ? 290 : 340 },
            children: [
              new TextRun({
                text: `${toKhmerDigits(rIdx + 1)}. ${resText}`,
                size: bodySize,
                font: FONT_KH,
              }),
              ...(isBi && resolutionsEn[rIdx]
                ? [new TextRun({ text: '\n' }), enRun(`${rIdx + 1}. ${resolutionsEn[rIdx]}`)]
                : []),
            ],
          })
      ),
      ...(data.meetingAllowanceNote
        ? [
            new Paragraph({
              alignment: AlignmentType.JUSTIFIED,
              spacing: { after: 80, line: 340 },
              children: [
                new TextRun({
                  text: `លក្ខខណ្ឌអត្ថប្រយោជន៍បន្ថែម៖ ${data.meetingAllowanceNote}`,
                  bold: true,
                  size: bodySize,
                  font: FONT_KH,
                }),
              ],
            }),
          ]
        : []),
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: { firstLine: 560 },
        spacing: { before: 60, after: 180, line: 340 },
        children: [
          new TextRun({
            text: 'កិច្ចប្រជុំបានបញ្ចប់ដោយបរិយាកាសស្និទ្ធស្នាល និងឯកភាពគ្នាទាំងស្រុង។ ភាគីទាំងពីរសូមចុះហត្ថលេខា និងផ្តិតស្នាមមេដៃទុកជាភស្តុតាងតទៅ។',
            size: bodySize,
            font: FONT_KH,
          }),
        ],
      }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: noBorder,
        rows: [
          new TableRow({
            cantSplit: true,
            children: [
              new TableCell({
                width: { size: 50, type: WidthType.PERCENTAGE },
                borders: noBorder,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [new TextRun({ text: 'តំណាងកម្មករនិយោជិត / សហជីព', bold: true, size: bodySize, font: FONT_KH })],
                  }),
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { after: 640 },
                    children: [new TextRun({ text: '(ហត្ថលេខា ឬស្នាមមេដៃ និងឈ្មោះ)', italics: true, size: smallSize, font: FONT_KH })],
                  }),
                  ...(data.unionRepName
                    ? [
                        new Paragraph({
                          alignment: AlignmentType.CENTER,
                          children: [new TextRun({ text: data.unionRepName, bold: true, size: bodySize, font: FONT_KH })],
                        }),
                      ]
                    : []),
                ],
              }),
              new TableCell({
                width: { size: 50, type: WidthType.PERCENTAGE },
                borders: noBorder,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [new TextRun({ text: 'តំណាងភាគីនិយោជក', bold: true, size: bodySize, font: FONT_KH })],
                  }),
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { after: 640 },
                    children: [new TextRun({ text: '(ហត្ថលេខា ឈ្មោះ និងត្រាក្រុមហ៊ុន)', italics: true, size: smallSize, font: FONT_KH })],
                  }),
                  ...(data.signatoryName
                    ? [
                        new Paragraph({
                          alignment: AlignmentType.CENTER,
                          children: [new TextRun({ text: data.signatoryName, bold: true, size: bodySize, font: FONT_KH })],
                        }),
                      ]
                    : []),
                ],
              }),
            ],
          }),
        ],
      }),
    ];

    sections.push({ properties: portraitSectionProps, children: page3Children });

    // =========================================================================
    // DOSSIER ATTACHMENT 3: NOTICE TO WORKERS (សេចក្តីជូនដំណឹងដល់កម្មករនិយោជិត)
    // =========================================================================
    const noticeParts = formatKhmerDateParts(data.noticeDate || data.signDate);
    const page4Children: (Paragraph | Table)[] = [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 20 },
        children: [new TextRun({ text: 'ព្រះរាជាណាចក្រកម្ពុជា', size: mottoTopSize, font: FONT_MOUL })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 20 },
        children: [new TextRun({ text: 'ជាតិ សាសនា ព្រះមហាក្សត្រ', size: mottoSubSize, font: FONT_MOUL })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 120 },
        children: [new TextRun({ text: '─────── ❖ ───────', size: 18 })],
      }),
      new Paragraph({
        spacing: { after: 30 },
        children: [new TextRun({ text: data.companyName, bold: true, size: bodySize, font: FONT_KH })],
      }),
      new Paragraph({
        spacing: { after: 30 },
        children: [
          new TextRun({
            text: `លេខ៖ ${data.noticeRefNo || `NOT-${data.letterNo || data.refNo}`}`,
            size: bodySize,
            font: FONT_KH,
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 120 },
        children: [new TextRun({ text: `អាសយដ្ឋាន៖ ${data.companyAddress || '---'}`, size: bodySize, font: FONT_KH })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 30 },
        children: [new TextRun({ text: 'សេចក្តីជូនដំណឹង', size: mottoTopSize, font: FONT_MOUL })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: isBi ? 90 : 140 },
        children: [
          new TextRun({
            text: 'ស្តីពីការព្យួរកិច្ចសន្យាការងារបណ្តោះអាសន្នរបស់កម្មករនិយោជិត',
            bold: true,
            size: bodySize,
            font: FONT_KH,
          }),
          ...(isBi
            ? [
                new TextRun({ text: '\n' }),
                enRun('OFFICIAL NOTICE ON TEMPORARY SUSPENSION OF EMPLOYMENT CONTRACTS', true),
              ]
            : []),
        ],
      }),
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({
            text: `ជូនចំពោះ៖ បងប្អូនកម្មករនិយោជិតទាំងអស់នៃ ${data.companyName}`,
            bold: true,
            size: bodySize,
            font: FONT_KH,
          }),
          ...(isBi
            ? [new TextRun({ text: '\n' }), enRun(`To: All Employees of ${data.companyName}`, true)]
            : []),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: { firstLine: 560 },
        spacing: { after: 80, line: isBi ? 300 : 340 },
        children: [
          new TextRun({
            text: `គណៈគ្រប់គ្រងនៃ ${data.companyName} សូមជម្រាបជូនដំណឹងដល់បងប្អូនកម្មករនិយោជិតទាំងអស់មេត្តាជ្រាបថា៖ ${buildSuspensionReasonParagraph(
              data.companyName,
              data.reasonText
            )}`,
            size: bodySize,
            font: FONT_KH,
          }),
          ...(isBi
            ? [
                new TextRun({ text: '\n' }),
                enRun(
                  `The Management of ${data.companyName} hereby informs all employees that: ${buildSuspensionReasonParagraphEn(
                    data.companyName,
                    data.reasonCategory,
                    data.reasonText
                  )}`
                ),
              ]
            : []),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: { firstLine: 560 },
        spacing: { after: 80, line: isBi ? 300 : 340 },
        children: [
          new TextRun({
            text: `ដោយទទួលបានការពិភាក្សា និងឯកភាពគ្នាជាមួយតំណាងកម្មករនិយោជិត/សហជីព តាមកំណត់ហេតុប្រជុំចុះថ្ងៃទី ${
              data.meetingMinutesDate || `${signParts.dayKh} ខែ ${signParts.monthKh} ឆ្នាំ ${signParts.yearKh}`
            } ក្រុមហ៊ុនសម្រេចព្យួរកិច្ចសន្យាការងារបណ្តោះអាសន្នចំពោះកម្មករនិយោជិតដែលមានឈ្មោះក្នុងបញ្ជីភ្ជាប់ ចំនួន ${totalKh} នាក់ (ស្រី ${femaleKh} នាក់) សម្រាប់រយៈពេល ${
              data.durationLabel || '............ ខែ/ថ្ងៃ'
            } ចាប់ពីថ្ងៃទី ${startParts.dayKh} ខែ ${startParts.monthKh} ឆ្នាំ ${startParts.yearKh} រហូតដល់ថ្ងៃទី ${endParts.dayKh} ខែ ${endParts.monthKh} ឆ្នាំ ${endParts.yearKh}។`,
            size: bodySize,
            font: FONT_KH,
          }),
          ...(isBi
            ? [
                new TextRun({ text: '\n' }),
                enRun(
                  `Following consultation and agreement with Workers/Union Representatives dated ${data.meetingMinutesDate || formatDateDDMMYYYY(data.signDate)}, the Enterprise hereby suspends employment contracts for ${counts.totalWorkers} listed employee(s) (${counts.femaleWorkers} female) for ${durationEn} from ${startEn} to ${endEn}.`
                ),
              ]
            : []),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: { firstLine: 560 },
        spacing: { after: 80, line: isBi ? 300 : 340 },
        children: [
          new TextRun({
            text:
              data.noticeBodyExtra ||
              'ក្នុងអំឡុងពេលព្យួរកិច្ចសន្យាការងារនេះ អតីតភាពការងាររបស់បងប្អូនកម្មករនិយោជិតត្រូវបានរក្សាទុកនៅដដែល ស្របតាមមាត្រា ៧១ នៃច្បាប់ស្តីពីការងារ។ បងប្អូនកម្មករនិយោជិតត្រូវត្រឡប់ចូលបំពេញការងារវិញជាធម្មតាក្រោយផុតរយៈពេលព្យួរ ឬរង់ចាំការជូនដំណឹងបន្ថែមពីផ្នែករដ្ឋបាល/ធនធានមនុស្ស។',
            size: bodySize,
            font: FONT_KH,
          }),
          ...(isBi
            ? [
                new TextRun({ text: '\n' }),
                enRun(
                  "During the suspension period, employees' seniority remains unchanged in accordance with Article 71 of the Labour Law. Employees shall resume work normally upon completion of the suspension period or await further notice from HR/Admin."
                ),
              ]
            : []),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: { firstLine: 560 },
        spacing: { after: 200, line: 340 },
        children: [
          new TextRun({
            text: 'អាស្រ័យហេតុនេះ សូមបងប្អូនកម្មករនិយោជិតទាំងអស់ជ្រាបជាព័ត៌មាន និងចូលរួមអនុវត្តដោយស្មារតីយោគយល់ខ្ពស់។',
            size: bodySize,
            font: FONT_KH,
          }),
        ],
      }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: noBorder,
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 52, type: WidthType.PERCENTAGE },
                borders: noBorder,
                children: [
                  new Paragraph({
                    spacing: { after: 30 },
                    children: [new TextRun({ text: 'ចម្លងជូន៖', bold: true, underline: {}, size: subSize, font: FONT_KH })],
                  }),
                  new Paragraph({ children: [new TextRun({ text: '- ក្រសួង / មន្ទីរការងារ និងបណ្តុះបណ្តាលវិជ្ជាជីវៈ', size: smallSize, font: FONT_KH })] }),
                  new Paragraph({ children: [new TextRun({ text: '- តំណាងកម្មករនិយោជិត / សហជីព', size: smallSize, font: FONT_KH })] }),
                  new Paragraph({ children: [new TextRun({ text: '- បិទផ្សាយលើក្ដារព័ត៌មានរោងចក្រ', size: smallSize, font: FONT_KH })] }),
                  new Paragraph({ children: [new TextRun({ text: '- ឯកសារ-កាលប្បវត្តិ', size: smallSize, font: FONT_KH })] }),
                ],
              }),
              new TableCell({
                width: { size: 48, type: WidthType.PERCENTAGE },
                borders: noBorder,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      new TextRun({
                        text: `ធ្វើនៅ ${data.signLocation || '........................'} ថ្ងៃទី ${noticeParts.dayKh} ខែ ${noticeParts.monthKh} ឆ្នាំ ${noticeParts.yearKh}`,
                        size: subSize,
                        font: FONT_KH,
                      }),
                    ],
                  }),
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [new TextRun({ text: data.signatoryTitle || 'នាយកក្រុមហ៊ុន / តំណាងនិយោជក', bold: true, size: bodySize, font: FONT_KH })],
                  }),
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { after: 680 },
                    children: [new TextRun({ text: '(ហត្ថលេខា ឈ្មោះ និងត្រាក្រុមហ៊ុន)', italics: true, size: smallSize, font: FONT_KH })],
                  }),
                  ...(data.signatoryName
                    ? [
                        new Paragraph({
                          alignment: AlignmentType.CENTER,
                          children: [new TextRun({ text: data.signatoryName, bold: true, size: bodySize, font: FONT_KH })],
                        }),
                      ]
                    : []),
                ],
              }),
            ],
          }),
        ],
      }),
    ];

    sections.push({ properties: portraitSectionProps, children: page4Children });

    // =========================================================================
    // DOSSIER ATTACHMENT 4: SUPPORTING EVIDENCE SUMMARY COVER SHEET
    // =========================================================================
    const evidenceLines = (
      data.evidenceSummary?.trim() || getDefaultEvidenceSummary('ECONOMIC', data.reasonText)
    ).split('\n');

    const uploadedList = data.evidenceFiles || [];

    const page5Children: (Paragraph | Table)[] = [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 20 },
        children: [new TextRun({ text: 'ព្រះរាជាណាចក្រកម្ពុជា', size: mottoTopSize, font: FONT_MOUL })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 20 },
        children: [new TextRun({ text: 'ជាតិ សាសនា ព្រះមហាក្សត្រ', size: mottoSubSize, font: FONT_MOUL })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 120 },
        children: [new TextRun({ text: '─────── ❖ ───────', size: 18 })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 140 },
        children: [
          new TextRun({
            text: 'បញ្ជីសង្ខេបឯកសារភស្តុតាងបញ្ជាក់ពីមូលហេតុព្យួរការងារ',
            size: mottoSubSize,
            font: FONT_MOUL,
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 40 },
        children: [new TextRun({ text: `ឈ្មោះក្រុមហ៊ុន/សហគ្រាស៖ ${data.companyName}`, bold: true, size: bodySize, font: FONT_KH })],
      }),
      new Paragraph({
        spacing: { after: 120 },
        children: [new TextRun({ text: `យោងលិខិតលេខ៖ ${data.letterNo || data.refNo}`, size: bodySize, font: FONT_KH })],
      }),
      ...evidenceLines.map(
        (line) =>
          new Paragraph({
            spacing: { after: 50, line: 320 },
            children: [new TextRun({ text: line, size: bodySize, font: FONT_KH })],
          })
      ),
      ...(uploadedList.length > 0
        ? [
            new Paragraph({
              spacing: { before: 140, after: 60 },
              children: [
                new TextRun({
                  text: `ឯកសារភស្តុតាងដែលបានភ្ជាប់ក្នុងប្រព័ន្ធ (${toKhmerDigits(uploadedList.length)} ឯកសារ)៖`,
                  bold: true,
                  size: bodySize,
                  font: FONT_KH,
                }),
              ],
            }),
            ...uploadedList.map(
              (f, idx) =>
                new Paragraph({
                  spacing: { after: 30 },
                  children: [
                    new TextRun({
                      text: `${toKhmerDigits(idx + 1)}. ${f.title || f.fileName} (${f.fileName})`,
                      size: subSize,
                      font: FONT_KH,
                    }),
                  ],
                })
            ),
          ]
        : []),
    ];

    sections.push({ properties: portraitSectionProps, children: page5Children });
  }

  const doc = new Document({ sections });

  return await Packer.toBlob(doc);
}
