import type ExcelJS from "exceljs";
import {
  normalizeStudentListColumns,
  studentListCellValue,
  studentListColumnHeader,
  type StudentListColumnId,
  type StudentListRow,
} from "@/lib/student-list";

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

const COLUMN_WIDTH: Record<StudentListColumnId, number> = {
  name: 28,
  gender: 12,
  year: 14,
  email: 32,
  phone: 18,
  ig: 18,
  engagement: 28,
  contact: 24,
};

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

export function studentListExportFilename(): string {
  return `Students-${new Date().toISOString().slice(0, 10)}.xlsx`;
}

export async function buildStudentListWorkbook(params: {
  students: StudentListRow[];
  columns: readonly StudentListColumnId[];
  engagementColumnLabel?: string;
}): Promise<ExcelJS.Workbook> {
  const ExcelJS = await loadExcelJS();
  const columns = normalizeStudentListColumns(params.columns);
  const engagementColumnLabel = params.engagementColumnLabel ?? "Engagement";
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Fold";
  const sheet = workbook.addWorksheet("Students");
  sheet.columns = columns.map((id) => ({
    key: id,
    width: COLUMN_WIDTH[id],
  }));

  const header = sheet.getRow(1);
  columns.forEach((id, index) => {
    header.getCell(index + 1).value = studentListColumnHeader(id, engagementColumnLabel);
  });
  applyHeaderRow(header);
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: columns.length },
  };

  params.students.forEach((student, rowIndex) => {
    const row = sheet.getRow(rowIndex + 2);
    columns.forEach((id, columnIndex) => {
      const cell = row.getCell(columnIndex + 1);
      cell.value = studentListCellValue(student, id);
      if (id === "phone") cell.numFmt = "@";
      styleDataCell(cell);
    });
  });

  return workbook;
}

export async function downloadStudentListWorkbook(params: {
  students: StudentListRow[];
  columns: readonly StudentListColumnId[];
  engagementColumnLabel?: string;
}): Promise<void> {
  const workbook = await buildStudentListWorkbook(params);
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = studentListExportFilename();
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
