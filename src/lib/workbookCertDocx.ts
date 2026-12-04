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
  convertMillimetersToTwip,
} from 'docx';
import { WorkbookWorkerForm } from './workbookCertUtils';
import { formatKhmerDateParts, toKhmerDigits } from './suspensionUtils';

export interface WorkbookCertDocxData {
  refNo: string;
  employerNameKh: string;
  employerNameEn: string;
  employerGender: 'MALE' | 'FEMALE' | string;
  employerNationality: string;
  enterpriseName: string;
  enterpriseNature: string;
  tinNo: string;
  registrationNo: string;
  empHouseNo: string;
  empStreet: string;
  empBlock: string;
  empVillage: string;
  empCommune: string;
  empDistrict: string;
  empProvince: string;
  empPhone: string;
  issueLocation: string;
  issueDate: string;
  workers: WorkbookWorkerForm[];
  fontSizePt?: number;
}

const FONT_MOUL = {
  name: 'Khmer OS Muol Light',
  ascii: 'Times New Roman',
  hAnsi: 'Times New Roman',
  cs: 'Khmer OS Muol Light',
};

const FONT_BODY = {
  name: 'Khmer OS Siemreap',
  ascii: 'Times New Roman',
  hAnsi: 'Times New Roman',
  cs: 'Khmer OS Siemreap',
};

const FONT_EN = {
  name: 'Times New Roman',
  ascii: 'Times New Roman',
  hAnsi: 'Times New Roman',
  cs: 'Times New Roman',
};

const tick = (cond: boolean) => (cond ? '☑' : '☐');
const fill = (val: string | undefined | null, dots = '....................') =>
  val && val.trim() ? val.trim() : dots;

export async function generateWorkbookCertDocxBlob(
  data: WorkbookCertDocxData
): Promise<Blob> {
  const basePt = data.fontSizePt || 10.5;
  const bodySize = Math.round(basePt * 2); // 10.5pt = 21
  const titleSize = Math.round((basePt + 2.5) * 2); // 13pt = 26
  const subTitleSize = Math.round((basePt + 1) * 2); // 11.5pt = 23
  const smallSize = Math.round((basePt - 1.5) * 2); // 9pt = 18

  const noBorder = {
    top: { style: BorderStyle.NONE, size: 0, color: 'auto' },
    bottom: { style: BorderStyle.NONE, size: 0, color: 'auto' },
    left: { style: BorderStyle.NONE, size: 0, color: 'auto' },
    right: { style: BorderStyle.NONE, size: 0, color: 'auto' },
  };

  const boxBorder = {
    top: { style: BorderStyle.SINGLE, size: 6, color: '0F172A' },
    bottom: { style: BorderStyle.SINGLE, size: 6, color: '0F172A' },
    left: { style: BorderStyle.SINGLE, size: 6, color: '0F172A' },
    right: { style: BorderStyle.SINGLE, size: 6, color: '0F172A' },
  };

  const issueParts = formatKhmerDateParts(data.issueDate);

  const runKh = (text: string, opts?: { bold?: boolean; underline?: boolean; size?: number }) =>
    new TextRun({
      text,
      font: FONT_BODY,
      size: opts?.size ?? bodySize,
      bold: opts?.bold,
      ...(opts?.underline ? { underline: {} } : {}),
    });

  const runVal = (val: string | undefined | null, dots = '........................') =>
    new TextRun({
      text: ` ${fill(val, dots)} `,
      font: FONT_BODY,
      size: bodySize,
      underline: {},
    });

  const workerList = data.workers.length > 0 ? data.workers : [];

  const sections = workerList.map((w) => {
    const children: (Paragraph | Table)[] = [
      // Header Row: Centered Title + Right 4x6 Photo Box
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: noBorder,
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 16, type: WidthType.PERCENTAGE },
                borders: noBorder,
                children: [new Paragraph({ text: '' })],
              }),
              new TableCell({
                width: { size: 66, type: WidthType.PERCENTAGE },
                borders: noBorder,
                verticalAlign: VerticalAlign.CENTER,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { after: 40 },
                    children: [
                      new TextRun({
                        text: 'វិញ្ញាបនបត្រមុខរបរកម្មករនិយោជិតខ្មែរ',
                        font: FONT_MOUL,
                        size: titleSize,
                      }),
                    ],
                  }),
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      new TextRun({
                        text: 'CAMBODIAN EMPLOYMENT CERTIFICATE',
                        font: FONT_EN,
                        bold: true,
                        size: subTitleSize,
                      }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 18, type: WidthType.PERCENTAGE },
                borders: boxBorder,
                verticalAlign: VerticalAlign.CENTER,
                margins: { top: 80, bottom: 80, left: 60, right: 60 },
                children: [
                  'បិទរូបថត 4x6',
                  'ដោយបោះត្រា',
                  'របស់រោងចក្រ',
                  'សហគ្រាសពីលើ',
                  'រូបថត',
                ].map(
                  (line) =>
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [new TextRun({ text: line, font: FONT_BODY, size: smallSize })],
                    })
                ),
              }),
            ],
          }),
        ],
      }),

      new Paragraph({ text: '', spacing: { after: 60 } }),

      // Employer Lines
      new Paragraph({
        spacing: { after: 40, line: 280 },
        children: [
          runKh('ខ្ញុំឈ្មោះជាភាសាខ្មែរ '),
          runVal(data.employerNameKh, '........................................'),
          runKh(' Name in Latin '),
          runVal(data.employerNameEn, '........................................'),
        ],
      }),
      new Paragraph({
        spacing: { after: 40, line: 280 },
        children: [
          runKh(`${tick(data.employerGender === 'MALE')} ប្រុស/Male    `),
          runKh(`${tick(data.employerGender === 'FEMALE')} ស្រី/Female    `),
          runKh('សញ្ជាតិ/Nationality '),
          runVal(data.employerNationality || 'ខ្មែរ', '........................................'),
        ],
      }),
      new Paragraph({
        spacing: { after: 40, line: 280 },
        children: [
          runKh('ជាម្ចាស់ ឬតំណាងរោងចក្រ សហគ្រាស/is the owner or representative of Enterprise '),
          runVal(data.enterpriseName, '..................................'),
          runKh(' ប្រភេទសហគ្រាស/Nature of Enterprise '),
          runVal(data.enterpriseNature, '..................................'),
        ],
      }),
      new Paragraph({
        spacing: { after: 40, line: 280 },
        children: [
          runKh('មានលេខអត្តសញ្ញាណកម្មសារពើពន្ធ (TIN) '),
          runVal(data.tinNo, '................................................................'),
        ],
      }),
      new Paragraph({
        spacing: { after: 40, line: 280 },
        children: [
          runKh('មានលេខចុះបញ្ជីពាណិជ្ជកម្ម/Registration No. '),
          runVal(data.registrationNo, '................................................................'),
        ],
      }),
      new Paragraph({
        spacing: { after: 40, line: 280 },
        children: [
          runKh('ដែលមានអាសយដ្ឋាន/Address: ផ្ទះលេខ/No. '),
          runVal(data.empHouseNo, '..........'),
          runKh(' ផ្លូវ/St. '),
          runVal(data.empStreet, '..........'),
          runKh(' ក្រុម/Block '),
          runVal(data.empBlock, '..........'),
          runKh(' ភូមិ/Village '),
          runVal(data.empVillage, '....................'),
        ],
      }),
      new Paragraph({
        spacing: { after: 40, line: 280 },
        children: [
          runKh('ឃុំ-សង្កាត់/Commune '),
          runVal(data.empCommune, '........................................'),
          runKh(' ក្រុង-ស្រុក-ខណ្ឌ/District '),
          runVal(data.empDistrict, '........................................'),
        ],
      }),
      new Paragraph({
        spacing: { after: 100, line: 280 },
        children: [
          runKh('រាជធានី-ខេត្ត/Province '),
          runVal(data.empProvince, '........................................'),
          runKh(' លេខទូរស័ព្ទ/Telephone No. '),
          runVal(data.empPhone, '........................................'),
          runKh(' ។'),
        ],
      }),

      // Certified That
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 20 },
        children: [new TextRun({ text: 'សូមបញ្ជាក់ថា', font: FONT_MOUL, size: subTitleSize })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 100 },
        children: [new TextRun({ text: 'CERTIFIED THAT', font: FONT_EN, bold: true, size: bodySize })],
      }),

      // 1-5 Employee Details
      new Paragraph({
        spacing: { after: 40, line: 280 },
        children: [
          runKh('១. ឈ្មោះជាភាសាខ្មែរ '),
          runVal(w.nameKh, '........................................'),
          runKh(' Name in Latin '),
          runVal(w.nameEn, '........................................'),
        ],
      }),
      new Paragraph({
        spacing: { after: 40, line: 280 },
        children: [
          runKh(`២. ${tick(w.gender === 'MALE')} ប្រុស/Male   `),
          runKh(`${tick(w.gender === 'FEMALE')} ស្រី/Female   `),
          runKh('លេខអត្តសញ្ញាណប័ណ្ណសញ្ជាតិខ្មែរ/ID No. '),
          runVal(w.nationalId, '........................................'),
        ],
      }),
      new Paragraph({
        spacing: { after: 40, line: 280 },
        children: [
          runKh('៣. ថ្ងៃខែឆ្នាំកំណើត/Date of Birth: ថ្ងៃទី/Day '),
          runVal(w.dobDay, '........'),
          runKh(' ខែ/Month '),
          runVal(w.dobMonth, '........'),
          runKh(' ឆ្នាំ/Year '),
          runVal(w.dobYear, '............'),
        ],
      }),
      new Paragraph({
        indent: { left: 360 },
        spacing: { after: 40, line: 280 },
        children: [
          runKh('ដែលមានអាសយដ្ឋានស្នាក់នៅបច្ចុប្បន្ន/Current Address: ផ្ទះលេខ/No. '),
          runVal(w.houseNo, '........'),
          runKh(' ផ្លូវ/St. '),
          runVal(w.street, '........'),
          runKh(' ក្រុម/Block '),
          runVal(w.block, '........'),
          runKh(' ភូមិ/Village '),
          runVal(w.village, '................'),
        ],
      }),
      new Paragraph({
        indent: { left: 360 },
        spacing: { after: 40, line: 280 },
        children: [
          runKh('ឃុំ-សង្កាត់/Commune '),
          runVal(w.commune, '..................................'),
          runKh(' ក្រុង-ស្រុក-ខណ្ឌ/District '),
          runVal(w.district, '..................................'),
          runKh(' រាជធានី-ខេត្ត/Province '),
          runVal(w.province, '........................'),
          runKh(' លេខទូរស័ព្ទ/Telephone No. '),
          runVal(w.phone, '........................'),
          runKh(' ។'),
        ],
      }),
      new Paragraph({
        spacing: { after: 40, line: 280 },
        children: [
          runKh('៤. ស្ថានភាពគ្រួសារ/Marital Status: '),
          runKh(`${tick(w.maritalStatus === 'SINGLE')} នៅលីវ/Single   `),
          runKh(`${tick(w.maritalStatus === 'DIVORCE')} លែងលះ/Divorce   `),
          runKh(`${tick(w.maritalStatus === 'MARRIED')} រៀបការនឹងឈ្មោះ/Married to `),
          runVal(w.marriedTo, '............................'),
          runKh(' លេខទូរស័ព្ទ/Telephone No. '),
          runVal(w.spousePhone, '........................'),
        ],
      }),
      new Paragraph({
        spacing: { after: 40, line: 280 },
        children: [
          runKh('៥. ព័ត៌មានទំនាក់ទំនងក្នុងករណីមានអាសន្ន/Emergency Contact: ឈ្មោះ/Name '),
          runVal(w.emergencyName, '........................................'),
        ],
      }),
      new Paragraph({
        indent: { left: 360 },
        spacing: { after: 40, line: 280 },
        children: [
          runKh('ត្រូវជា/Relationship   '),
          runKh(`${tick(w.emergencyRel === 'SPOUSE')} ប្តីប្រពន្ធ/Spouse   `),
          runKh(`${tick(w.emergencyRel === 'PARENT')} ឪពុកម្តាយ/Parent   `),
          runKh(`${tick(w.emergencyRel === 'SIBLING')} បងប្អូន/Sibling   `),
          runKh(`${tick(w.emergencyRel === 'OTHER')} ផ្សេងៗ/Other `),
          runVal(w.emergencyRel === 'OTHER' ? w.emergencyRelOther : '', '............'),
        ],
      }),
      new Paragraph({
        indent: { left: 360 },
        spacing: { after: 40, line: 280 },
        children: [
          runKh('ដែលមានអាសយដ្ឋានស្នាក់នៅបច្ចុប្បន្ន/Current Address: ផ្ទះលេខ/No. '),
          runVal(w.emgHouseNo, '........'),
          runKh(' ផ្លូវ/St. '),
          runVal(w.emgStreet, '........'),
          runKh(' ក្រុម/Block '),
          runVal(w.emgBlock, '........'),
          runKh(' ភូមិ/Village '),
          runVal(w.emgVillage, '................'),
        ],
      }),
      new Paragraph({
        indent: { left: 360 },
        spacing: { after: 80, line: 280 },
        children: [
          runKh('ឃុំ-សង្កាត់/Commune '),
          runVal(w.emgCommune, '............................'),
          runKh(' ក្រុង-ស្រុក-ខណ្ឌ/District '),
          runVal(w.emgDistrict, '............................'),
          runKh(' រាជធានី-ខេត្ត/Province '),
          runVal(w.emgProvince, '....................'),
          runKh(' លេខទូរស័ព្ទខ្សែទី១/1st Telephone No. '),
          runVal(w.emgPhone1, '....................'),
          runKh(' លេខទូរស័ព្ទខ្សែទី២/2nd Telephone No. '),
          runVal(w.emgPhone2, '....................'),
          runKh(' ។'),
        ],
      }),

      // Recruitment & Salary
      new Paragraph({
        spacing: { after: 80, line: 280 },
        children: [
          runKh('ត្រូវបានជ្រើសរើសឱ្យបំពេញមុខងារ-តួនាទីជា/is recruited as '),
          runVal(w.position, '..................................'),
          runKh(' ដោយមានប្រាក់ឈ្នួលប្រចាំខែចំនួន/with monthly salary of '),
          runVal(w.monthlySalary, '........................'),
          runKh(' ថ្ងៃ/ខែ/ឆ្នាំចូលធ្វើការ/Start Working Date '),
          runVal(w.startWorkingDate, '........................'),
          runKh(' នៅក្នុងរោងចក្រ សហគ្រាសរបស់យើងខ្ញុំ។'),
        ],
      }),

      // Closing Purpose
      new Paragraph({
        spacing: { after: 30, line: 280 },
        children: [
          runKh('វិញ្ញាបនបត្រនេះចេញជូនសាមីខ្លួន ដើម្បីស្នើសុំធ្វើសៀវភៅការងារ និងបណ្ណសម្គាល់កម្មករនិយោជិតខ្មែរ។'),
        ],
      }),
      new Paragraph({
        spacing: { after: 100 },
        children: [
          new TextRun({
            text: 'This certificate is issued for the concerned person to apply for Cambodian Employment Book and Worker Card.',
            font: FONT_EN,
            size: bodySize,
          }),
        ],
      }),

      // Signature Block (Right-aligned)
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: { after: 40 },
        children: [
          runVal(data.issueLocation || 'រាជធានីភ្នំពេញ', '........................'),
          runKh(' ថ្ងៃទី '),
          runVal(issueParts.dayKh, '......'),
          runKh(' ខែ '),
          runVal(issueParts.monthKh, '............'),
          runKh(' ឆ្នាំ '),
          runVal(toKhmerDigits(issueParts.year), '..........'),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: { after: 20 },
        children: [
          new TextRun({
            text: 'ហត្ថលេខា និងត្រារោងចក្រ សហគ្រាស',
            font: FONT_MOUL,
            size: bodySize,
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        children: [
          new TextRun({
            text: 'Signature and Stamp of Enterprise',
            font: FONT_EN,
            size: bodySize,
          }),
        ],
      }),
    ];

    return {
      properties: {
        page: {
          size: {
            width: convertMillimetersToTwip(210),
            height: convertMillimetersToTwip(297),
            orientation: PageOrientation.PORTRAIT,
          },
          margin: {
            top: convertMillimetersToTwip(11),
            bottom: convertMillimetersToTwip(11),
            left: convertMillimetersToTwip(13),
            right: convertMillimetersToTwip(13),
          },
        },
      },
      children,
    };
  });

  const doc = new Document({ sections });
  return await Packer.toBlob(doc);
}
