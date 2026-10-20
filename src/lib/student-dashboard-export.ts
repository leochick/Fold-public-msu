import type ExcelJS from "exceljs";
import {
  studentDashboardGenderLabel,
  studentDashboardName,
  studentDashboardYearLabel,
  type StudentDashboardStudent,
} from "@/lib/student-dashboard";

async function loadExcelJS() {
  const mod = await import("exceljs");
  return mod.default;
}

const HEADER_FILL: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FF1F2937" },
};

const HEADER_FONT: Partial<ExcelJS.Font> = {
  bold: true,
  color: { argb: "FFFFFFFF" },
  size: 11,
};

const HEADERS = ["Name", "Gender", "Year", "Email", "Phone"] as const;

function applyHeaderRow(row: ExcelJS.Row) {
  row.eachCell((cell) => {
    cell.fill = HEADER_FILL;
    cell.font = HEADER_FONT;
    cell.alignment = { vertical: "middle", horizontal: "left", wrapText: true };
    cell.border = {
      bottom: { style: "thin", color: { argb: "FF111827" } },
    };
  });
  row.height = 22;
}

function styleDataCell(cell: ExcelJS.Cell) {
  cell.alignment = { vertical: "middle", horizontal: "left", wrapText: true };
  cell.border = {
    top: { style: "hair", color: { argb: "FFE5E7EB" } },
    bottom: { style: "hair", color: { argb: "FFE5E7EB" } },
    left: { style: "hair", color: { argb: "FFE5E7EB" } },
    right: { style: "hair", color: { argb: "FFE5E7EB" } },
  };
}

export function studentDashboardExportFilename(from: string, to: string): string {
  return `Student-Dashboard-${from}-to-${to}.xlsx`;
}

export async function buildStudentDashboardWorkbook(
  students: StudentDashboardStudent[]
): Promise<ExcelJS.Workbook> {
  const ExcelJS = await loadExcelJS();
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Fold";
  const sheet = workbook.addWorksheet("Students");
  sheet.columns = [
    { key: "name", width: 28 },
    { key: "gender", width: 12 },
    { key: "year", width: 14 },
    { key: "email", width: 32 },
    { key: "phone", width: 18 },
  ];

  const header = sheet.getRow(1);
  HEADERS.forEach((label, index) => {
    header.getCell(index + 1).value = label;
  });
  applyHeaderRow(header);
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: HEADERS.length },
  };

  students.forEach((student, index) => {
    const row = sheet.getRow(index + 2);
    const values = [
      studentDashboardName(student),
      studentDashboardGenderLabel(student.gender),
      studentDashboardYearLabel(student.year),
      student.email?.trim() ?? "",
      student.phone?.trim() ?? "",
    ];
    values.forEach((value, column) => {
      const cell = row.getCell(column + 1);
      cell.value = value;
      if (column === 4) cell.numFmt = "@";
      styleDataCell(cell);
    });
  });

  return workbook;
}

export async function downloadStudentDashboardWorkbook(
  students: StudentDashboardStudent[],
  from: string,
  to: string
): Promise<void> {
  const workbook = await buildStudentDashboardWorkbook(students);
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = studentDashboardExportFilename(from, to);
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
