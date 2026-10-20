const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const STUDENT_DASHBOARD_YEARS = [
  "freshman",
  "sophomore",
  "junior",
  "senior",
  "grad",
  "other",
] as const;

export type StudentDashboardYear = (typeof STUDENT_DASHBOARD_YEARS)[number];
export type StudentDashboardGender = "M" | "F";

export type StudentDashboardEvent = {
  id: number;
  name: string;
  /** Calendar date, YYYY-MM-DD. */
  startDate: string;
};

export type StudentDashboardStudent = {
  id: number;
  firstName: string;
  lastName: string | null;
  gender: StudentDashboardGender | null;
  year: StudentDashboardYear | null;
  email: string | null;
  phone: string | null;
  attendedEventIds: number[];
};

const YEAR_LABELS: Record<StudentDashboardYear, string> = {
  freshman: "Freshman",
  sophomore: "Sophomore",
  junior: "Junior",
  senior: "Senior",
  grad: "Grad",
  other: "Other",
};

export function isValidStudentDashboardRange(from: string, to: string): boolean {
  return ISO_DATE.test(from) && ISO_DATE.test(to) && from <= to;
}

export function parseStudentDashboardEventIds(raw: string | undefined): number[] {
  if (!raw) return [];
  const ids: number[] = [];
  const seen = new Set<number>();
  for (const part of raw.split(",")) {
    const id = Number(part.trim());
    if (!Number.isInteger(id) || id <= 0 || seen.has(id)) continue;
    seen.add(id);
    ids.push(id);
  }
  return ids;
}

export function serializeStudentDashboardEventIds(ids: number[]): string {
  return [...new Set(ids.filter((id) => Number.isInteger(id) && id > 0))]
    .sort((a, b) => a - b)
    .join(",");
}

export function studentDashboardName(
  student: Pick<StudentDashboardStudent, "firstName" | "lastName">
): string {
  return [student.firstName, student.lastName].filter(Boolean).join(" ");
}

export function studentDashboardGenderLabel(gender: StudentDashboardGender | null): string {
  if (gender === "M") return "Male";
  if (gender === "F") return "Female";
  return "";
}

export function studentDashboardYearLabel(year: StudentDashboardYear | null): string {
  if (!year) return "";
  return YEAR_LABELS[year];
}

export function asStudentDashboardYear(value: string | null | undefined): StudentDashboardYear | null {
  if (!value) return null;
  return (STUDENT_DASHBOARD_YEARS as readonly string[]).includes(value)
    ? (value as StudentDashboardYear)
    : null;
}

export function asStudentDashboardGender(
  value: string | null | undefined
): StudentDashboardGender | null {
  if (value === "M" || value === "F") return value;
  return null;
}

/**
 * Students who attended an event whose start date falls in the range.
 * An empty event selection includes every event in that range.
 */
export function filterStudentDashboardStudents(
  students: StudentDashboardStudent[],
  events: StudentDashboardEvent[],
  opts: { from: string; to: string; eventIds: number[] }
): StudentDashboardStudent[] {
  if (!isValidStudentDashboardRange(opts.from, opts.to)) return [];

  const selected = opts.eventIds.length > 0 ? new Set(opts.eventIds) : null;
  const allowed = new Set<number>();
  for (const event of events) {
    if (!ISO_DATE.test(event.startDate)) continue;
    if (event.startDate < opts.from || event.startDate > opts.to) continue;
    if (selected && !selected.has(event.id)) continue;
    allowed.add(event.id);
  }

  return students
    .filter((student) => student.attendedEventIds.some((eventId) => allowed.has(eventId)))
    .sort((a, b) => {
      const byLast = (a.lastName ?? "").localeCompare(b.lastName ?? "", undefined, {
        sensitivity: "base",
      });
      if (byLast !== 0) return byLast;
      const byFirst = a.firstName.localeCompare(b.firstName, undefined, { sensitivity: "base" });
      if (byFirst !== 0) return byFirst;
      return a.id - b.id;
    });
}
