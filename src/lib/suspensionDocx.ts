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
  customSubject?: string;
  customIntro?: string;
  customBodyReason?: string;
  customBodyRequest?: string;
  customClosing?: string;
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

  const basePt = data.fontSizePt || 10.5;
  const bodySize = Math.round(basePt * 2); // 10.5pt = 21 half-points
  const subSize = Math.round((basePt - 0.5) * 2); // 10pt = 20
  const smallSize = Math.round((basePt - 1) * 2); // 9.5pt = 19
  const mottoTopSize = Math.round((basePt + 1) * 2); // 11.5pt = 23
  const mottoSubSize = Math.round(basePt * 2); // 10.5pt = 21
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
      spacing: { after: 20 },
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
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 140 },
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
      spacing: { after: 140 },
      children: [
        new TextRun({
          text: recipientFull,
          bold: false,
          size: mottoSubSize,
          font: FONT_MOUL,
        }),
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
                  spacing: { after: 80 },
                  children: [
                    new TextRun({ text: 'កម្មវត្ថុ៖', bold: true, size: bodySize, font: FONT_KH }),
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
                  spacing: { after: 80 },
                  children: [
                    new TextRun({ text: subjectLine, bold: true, size: bodySize, font: FONT_KH }),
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
                  spacing: { after: 30 },
                  children: [
                    new TextRun({
                      text: '- ច្បាប់ស្តីពីការងារ ត្រង់មាត្រា ៧១ និងបទប្បញ្ញត្តិពាក់ព័ន្ធជាធរមាន',
                      size: bodySize,
                      font: FONT_KH,
                    }),
                  ],
                }),
                new Paragraph({
                  spacing: { after: 30 },
                  children: [
                    new TextRun({
                      text: `- លិខិតចុះបញ្ជីការសហគ្រាស លេខ ${data.enterpriseRegNo || '.............................'} ចុះថ្ងៃទី ${data.enterpriseRegDate || '....... ខែ ............ ឆ្នាំ ២០......'}`,
                      size: bodySize,
                      font: FONT_KH,
                    }),
                  ],
                }),
                new Paragraph({
                  spacing: { after: 120 },
                  children: [
                    new TextRun({
                      text: `- កំណត់ហេតុប្រជុំពិភាក្សាជាមួយតំណាងកម្មករនិយោជិត/សហជីព ចុះថ្ងៃទី ${data.meetingMinutesDate || '....... ខែ ............ ឆ្នាំ ២០......'}`,
                      size: bodySize,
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

    // Body Paragraphs
    new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      indent: { firstLine: 560 },
      spacing: { after: 120, line: 340 },
      children: [new TextRun({ text: introParagraph, size: bodySize, font: FONT_KH })],
    }),
    new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      indent: { firstLine: 560 },
      spacing: { after: 120, line: 340 },
      children: [new TextRun({ text: reasonParagraph, size: bodySize, font: FONT_KH })],
    }),
    new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      indent: { firstLine: 560 },
      spacing: { after: 120, line: 340 },
      children: [new TextRun({ text: requestParagraph, size: bodySize, font: FONT_KH })],
    }),
    new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      indent: { firstLine: 560 },
      spacing: { after: 240, line: 340 },
      children: [new TextRun({ text: closingParagraph, size: bodySize, font: FONT_KH })],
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
                    new TextRun({ text: 'ឯកសារភ្ជាប់៖', bold: true, underline: {}, size: subSize, font: FONT_KH }),
                  ],
                }),
                ...attachments.map(
                  (att) =>
                    new Paragraph({
                      spacing: { after: 20 },
                      children: [
                        new TextRun({ text: `- ${att}`, size: smallSize, font: FONT_KH }),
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
  const headers = [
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

  const doc = new Document({
    sections: [
      {
        properties: {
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
        },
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
    ],
  });

  return await Packer.toBlob(doc);
}
