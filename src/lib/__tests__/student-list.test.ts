import { describe, expect, it } from "vitest";
import {
  buildStudentListWorkbook,
  studentListExportFilename,
} from "@/lib/student-list-export";
import {
  DEFAULT_STUDENT_LIST_COLUMNS,
  defaultStudentListDateRange,
  filterStudentListRows,
  studentListCellValue,
  studentListEventTypeOptions,
  toggleStudentListColumn,
  type StudentListRow,
} from "@/lib/student-list";

const students: StudentListRow[] = [
  {
    id: 1,
    firstName: "Jayden",
    lastName: "Hawthorne",
    gender: "M",
    year: "freshman",
    engagement: "Active (1-2 events)",
    igHandle: "jayden",
    primaryContact: "IG",
    email: "jayden@example.com",
    phone: "517-555-0101",
    attendances: [
      { eventType: "Weekly", eventDate: "2024-09-01" },
      { eventType: "Weekly", eventDate: "2025-09-10" },
    ],
  },
  {
    id: 2,
    firstName: "Regina",
    lastName: "Carbajal",
    gender: "F",
    year: "junior",
    engagement: null,
    igHandle: null,
    primaryContact: null,
    email: "regina@example.com",
    phone: null,
    attendances: [
      { eventType: "Social", eventDate: "2024-05-01" },
      { eventType: "Social", eventDate: "2025-10-20" },
    ],
  },
  {
    id: 3,
    firstName: "Sam",
    lastName: "Lee",
    gender: null,
    year: "grad",
    engagement: null,
    igHandle: "samlee",
    primaryContact: "Text",
    email: null,
    phone: "517-555-0144",
    attendances: [{ eventType: "Weekly", eventDate: "2026-01-20" }],
  },
  {
    id: 4,
    firstName: "Alex",
    lastName: "Ng",
    gender: "M",
    year: "senior",
    engagement: null,
    igHandle: null,
    primaryContact: null,
    email: "alex@example.com",
    phone: null,
    attendances: [{ eventType: "Weekly", eventDate: "2024-09-12" }],
  },
];

describe("student list columns", () => {
  it("starts with name, gender, year, and email, and keeps name selected", () => {
    expect(DEFAULT_STUDENT_LIST_COLUMNS).toEqual(["name", "gender", "year", "email"]);
    expect(toggleStudentListColumn(["name", "gender"], "name")).toEqual(["name", "gender"]);
    expect(toggleStudentListColumn(["name", "gender", "year", "email"], "phone")).toEqual([
      "name",
      "gender",
      "year",
      "email",
      "phone",
    ]);
  });
});

describe("filterStudentListRows", () => {
  it("keeps the full roster when the dates are blank", () => {
    const matches = filterStudentListRows(students, {
      query: "",
      from: "",
      to: "",
      eventTypes: [],
    });
    expect(matches.map((student) => student.id)).toEqual([1, 2, 3, 4]);
  });

  it("keeps students who attended any event in the range, even if they started earlier", () => {
    const matches = filterStudentListRows(students, {
      query: "",
      from: "2025-09-01",
      to: "2025-10-31",
      eventTypes: [],
    });
    expect(matches.map((student) => student.id)).toEqual([1, 2]);
  });

  it("combines the date range with search", () => {
    const matches = filterStudentListRows(students, {
      query: "regina",
      from: "2025-09-01",
      to: "2026-12-31",
      eventTypes: [],
    });
    expect(matches.map((student) => student.id)).toEqual([2]);
  });

  it("ignores an earlier first attendance when a later event matches the type and dates", () => {
    const matches = filterStudentListRows(students, {
      query: "",
      from: "2025-09-01",
      to: "2025-10-31",
      eventTypes: ["Weekly"],
    });
    expect(matches.map((student) => student.id)).toEqual([1]);
  });

  it("returns nothing when the start date is after the end date", () => {
    const matches = filterStudentListRows(students, {
      query: "",
      from: "2026-02-01",
      to: "2025-09-01",
      eventTypes: [],
    });
    expect(matches).toEqual([]);
  });
});

describe("defaultStudentListDateRange", () => {
  it("uses the semester start and stops at today while the semester is open", () => {
    expect(
      defaultStudentListDateRange(
        { from: "2025-08-20", to: "2025-12-15" },
        "2025-10-20"
      )
    ).toEqual({ from: "2025-08-20", to: "2025-10-20" });
  });

  it("keeps the semester end when that day is already past", () => {
    expect(
      defaultStudentListDateRange(
        { from: "2025-08-20", to: "2025-09-01" },
        "2025-10-20"
      )
    ).toEqual({ from: "2025-08-20", to: "2025-09-01" });
  });

  it("lists distinct event types in alphabetical order", () => {
    expect(studentListEventTypeOptions(["Social", " Weekly ", null, "Social", ""])).toEqual([
      "Social",
      "Weekly",
    ]);
  });
});

describe("student list export", () => {
  it("writes only the columns that are displayed", async () => {
    const columns = toggleStudentListColumn(DEFAULT_STUDENT_LIST_COLUMNS, "phone");
    const workbook = await buildStudentListWorkbook({
      students: students.slice(0, 1),
      columns,
      engagementColumnLabel: "Engagement (Fall 2025)",
    });
    const sheet = workbook.getWorksheet("Students");
    expect([1, 2, 3, 4, 5].map((column) => sheet?.getRow(1).getCell(column).value)).toEqual([
      "Name",
      "Gender",
      "Year",
      "Email",
      "Phone",
    ]);
    expect(sheet?.getRow(2).getCell(1).value).toBe("Jayden Hawthorne");
    expect(sheet?.getRow(2).getCell(2).value).toBe("Male");
    expect(sheet?.getRow(2).getCell(3).value).toBe("Freshman");
    expect(sheet?.getRow(2).getCell(4).value).toBe("jayden@example.com");
    expect(sheet?.getRow(2).getCell(5).value).toBe("517-555-0101");
    expect(studentListCellValue(students[2], "year")).toBe("Grad");
    expect(studentListExportFilename()).toMatch(/^Students-\d{4}-\d{2}-\d{2}\.xlsx$/);
  });
});
