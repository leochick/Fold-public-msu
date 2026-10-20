const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const STUDENT_LIST_COLUMNS = [
  { id: "name", label: "Name", required: true },
  { id: "gender", label: "Gender", required: false },
  { id: "year", label: "Year", required: false },
  { id: "email", label: "Email", required: false },
  { id: "phone", label: "Phone", required: false },
  { id: "ig", label: "IG", required: false },
  { id: "engagement", label: "Engagement", required: false },
  { id: "contact", label: "Contact", required: false },
] as const;

export type StudentListColumnId = (typeof STUDENT_LIST_COLUMNS)[number]["id"];

export const DEFAULT_STUDENT_LIST_COLUMNS: StudentListColumnId[] = [
  "name",
  "gender",
  "year",
  "email",
];

export type StudentListRow = {
  id: number;
  firstName: string;
  lastName: string | null;
  gender: string | null;
  year: string | null;
  engagement: string | null;
  igHandle: string | null;
  primaryContact: string | null;
  email: string | null;
  phone: string | null;
  /** Calendar date the student was added, YYYY-MM-DD. */
  createdOn: string;
};

const YEAR_LABELS: Record<string, string> = {
  freshman: "Freshman",
  sophomore: "Sophomore",
  junior: "Junior",
  senior: "Senior",
  grad: "Grad",
  other: "Other",
};

export function studentListName(student: Pick<StudentListRow, "firstName" | "lastName">): string {
  return [student.firstName, student.lastName].filter(Boolean).join(" ");
}

export function studentListGenderLabel(gender: string | null | undefined): string {
  if (gender === "M") return "Male";
  if (gender === "F") return "Female";
  return "";
}

export function studentListYearLabel(year: string | null | undefined): string {
  if (!year) return "";
  return YEAR_LABELS[year] ?? year;
}

export function isStudentListColumnId(value: string): value is StudentListColumnId {
  return STUDENT_LIST_COLUMNS.some((column) => column.id === value);
}

/** Keeps Name selected and returns columns in display order. */
export function normalizeStudentListColumns(ids: readonly string[]): StudentListColumnId[] {
  const selected = new Set(ids);
  selected.add("name");
  return STUDENT_LIST_COLUMNS.map((column) => column.id).filter((id) => selected.has(id));
}

export function toggleStudentListColumn(
  ids: readonly StudentListColumnId[],
  id: StudentListColumnId
): StudentListColumnId[] {
  if (id === "name") return normalizeStudentListColumns(ids);
  const next = ids.includes(id) ? ids.filter((columnId) => columnId !== id) : [...ids, id];
  return normalizeStudentListColumns(next);
}

export function studentListColumnHeader(
  id: StudentListColumnId,
  engagementColumnLabel = "Engagement"
): string {
  if (id === "engagement") return engagementColumnLabel;
  return STUDENT_LIST_COLUMNS.find((column) => column.id === id)?.label ?? id;
}

export function studentListColumnSummary(ids: readonly StudentListColumnId[]): string {
  const labels = normalizeStudentListColumns(ids).map((id) => studentListColumnHeader(id));
  if (labels.length === STUDENT_LIST_COLUMNS.length) return "All";
  return labels.join(", ");
}

export function studentListCellValue(
  student: StudentListRow,
  columnId: StudentListColumnId
): string {
  switch (columnId) {
    case "name":
      return studentListName(student);
    case "gender":
      return studentListGenderLabel(student.gender);
    case "year":
      return studentListYearLabel(student.year);
    case "email":
      return student.email?.trim() ?? "";
    case "phone":
      return student.phone?.trim() ?? "";
    case "ig":
      return student.igHandle?.trim() ? `@${student.igHandle.trim().replace(/^@/, "")}` : "";
    case "engagement":
      return student.engagement?.trim() ?? "";
    case "contact":
      return student.primaryContact?.trim() ?? "";
    default:
      return "";
  }
}

export function studentListDateRangeError(from: string, to: string): string | null {
  if (from && !ISO_DATE.test(from)) return "Enter a valid start date.";
  if (to && !ISO_DATE.test(to)) return "Enter a valid end date.";
  if (from && to && from > to) return "Start date must be on or before the end date.";
  return null;
}

function studentMatchesQuery(student: StudentListRow, query: string): boolean {
  const haystack = [
    student.firstName,
    student.lastName ?? "",
    studentListName(student),
    studentListGenderLabel(student.gender),
    studentListYearLabel(student.year),
    student.year ?? "",
    student.igHandle ?? "",
    student.email ?? "",
    student.phone ?? "",
    student.primaryContact ?? "",
    student.engagement ?? "",
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(query);
}

export function filterStudentListRows(
  students: StudentListRow[],
  opts: { query: string; from: string; to: string }
): StudentListRow[] {
  if (studentListDateRangeError(opts.from, opts.to)) return [];
  const query = opts.query.trim().toLowerCase();
  return students.filter((student) => {
    if (opts.from && (!ISO_DATE.test(student.createdOn) || student.createdOn < opts.from)) {
      return false;
    }
    if (opts.to && (!ISO_DATE.test(student.createdOn) || student.createdOn > opts.to)) {
      return false;
    }
    if (query && !studentMatchesQuery(student, query)) return false;
    return true;
  });
}
