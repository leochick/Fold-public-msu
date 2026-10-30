import type ExcelJS from "exceljs";
import { studentListGenderLabel, studentListYearLabel } from "@/lib/student-list";
import {
  regularsForEvents,
  studentDisplayName,
  type RegularsAttendance,
  type RegularsContainer,
  type RegularsEvent,
  type RegularsStudent,
} from "@/lib/regulars";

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

export const REGULARS_EXPORT_HEADERS = [
  "Name",
  "Year",
  "Gender",
  "Email",
  "Phone",
  "Events Shown Up To",
] as const;

export type RegularsExportRow = {
  name: string;
  year: string;
  gender: string;
  email: string;
  phone: string;
  eventsShownUpTo: string;
};

export type RegularsExportInput = {
  semesterName: string;
  containers: RegularsContainer[];
  students: RegularsStudent[];
  events: RegularsEvent[];
  attendances: RegularsAttendance[];
  minimum: number;
};

function sanitizeFilename(name: string): string {
  const cleaned = name
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "")
    .replace(/\s+/g, "-")
    .slice(0, 80);
  return cleaned || "semester";
}

export function regularsExportFilename(semesterName: string, now = new Date()): string {
  const date = now.toISOString().slice(0, 10);
  return `Regulars-${sanitizeFilename(semesterName)}-${date}.xlsx`;
}

function eventsAttendedByStudent(
  studentId: number,
  events: RegularsEvent[],
  attendances: RegularsAttendance[]
): RegularsEvent[] {
  const eventsById = new Map(events.map((event) => [event.id, event]));
  const seen = new Set<number>();
  const attended: RegularsEvent[] = [];
  for (const row of attendances) {
    if (row.studentId !== studentId || seen.has(row.eventId)) continue;
    const event = eventsById.get(row.eventId);
    if (!event) continue;
    seen.add(row.eventId);
    attended.push(event);
  }
  return attended.sort((a, b) => {
    const byDate = a.startDate.localeCompare(b.startDate);
    if (byDate !== 0) return byDate;
    return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
  });
}

/** Students who meet the minimum in at least one container, one row each. */
export function buildRegularsExportRows(input: RegularsExportInput): RegularsExportRow[] {
  const included = new Map<number, RegularsStudent>();
  for (const container of input.containers) {
    for (const student of regularsForEvents(
      container.eventIds,
      input.students,
      input.attendances,
      input.minimum
    )) {
      if (!included.has(student.id)) included.set(student.id, student);
    }
  }

  return [...included.values()]
    .sort((a, b) =>
      studentDisplayName(a).localeCompare(studentDisplayName(b), undefined, { sensitivity: "base" })
    )
    .map((student) => ({
      name: studentDisplayName(student),
      year: studentListYearLabel(student.year),
      gender: studentListGenderLabel(student.gender),
      email: student.email?.trim() ?? "",
      phone: student.phone?.trim() ?? "",
      eventsShownUpTo: eventsAttendedByStudent(student.id, input.events, input.attendances)
        .map((event) => event.name)
        .join(", "),
    }));
}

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

export async function buildRegularsWorkbook(input: RegularsExportInput): Promise<ExcelJS.Workbook> {
  const ExcelJS = await loadExcelJS();
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Fold";
  workbook.created = new Date();
  workbook.modified = new Date();

  const sheet = workbook.addWorksheet("Regulars");
  sheet.columns = [
    { key: "name", width: 28 },
    { key: "year", width: 14 },
    { key: "gender", width: 12 },
    { key: "email", width: 32 },
    { key: "phone", width: 18 },
    { key: "eventsShownUpTo", width: 48 },
  ];

  const header = sheet.getRow(1);
  REGULARS_EXPORT_HEADERS.forEach((label, index) => {
    header.getCell(index + 1).value = label;
  });
  applyHeaderRow(header);
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: REGULARS_EXPORT_HEADERS.length },
  };

  buildRegularsExportRows(input).forEach((data, index) => {
    const row = sheet.getRow(index + 2);
    const values = [
      data.name,
      data.year,
      data.gender,
      data.email,
      data.phone,
      data.eventsShownUpTo,
    ];
    values.forEach((value, columnIndex) => {
      const cell = row.getCell(columnIndex + 1);
      cell.value = value;
      if (columnIndex === 4) cell.numFmt = "@";
      styleDataCell(cell);
    });
  });

  return workbook;
}

export async function downloadRegularsWorkbook(input: RegularsExportInput): Promise<void> {
  const workbook = await buildRegularsWorkbook(input);
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = regularsExportFilename(input.semesterName);
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
