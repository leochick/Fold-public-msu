import { describe, expect, it } from "vitest";
import {
  buildStudentDashboardWorkbook,
  studentDashboardExportFilename,
} from "@/lib/student-dashboard-export";
import {
  filterStudentDashboardStudents,
  parseStudentDashboardEventIds,
  serializeStudentDashboardEventIds,
  type StudentDashboardEvent,
  type StudentDashboardStudent,
} from "@/lib/student-dashboard";

const events: StudentDashboardEvent[] = [
  { id: 1, name: "Fall Retreat", startDate: "2025-09-27" },
  { id: 2, name: "Thursday Night", startDate: "2025-10-09" },
  { id: 3, name: "Spring Social", startDate: "2026-04-16" },
];

const students: StudentDashboardStudent[] = [
  {
    id: 1,
    firstName: "Jayden",
    lastName: "Hawthorne",
    gender: "M",
    year: "freshman",
    email: "jayden@example.com",
    phone: "517-555-0101",
    attendedEventIds: [1, 2],
  },
  {
    id: 2,
    firstName: "Regina",
    lastName: "Carbajal",
    gender: "F",
    year: "junior",
    email: "regina@example.com",
    phone: null,
    attendedEventIds: [2],
  },
  {
    id: 3,
    firstName: "Nolan",
    lastName: null,
    gender: null,
    year: "grad",
    email: null,
    phone: "517-555-0199",
    attendedEventIds: [3],
  },
  {
    id: 4,
    firstName: "Sam",
    lastName: "Lee",
    gender: "M",
    year: null,
    email: "sam@example.com",
    phone: "517-555-0144",
    attendedEventIds: [1],
  },
];

describe("parseStudentDashboardEventIds", () => {
  it("keeps positive integer ids and drops blanks and duplicates", () => {
    expect(parseStudentDashboardEventIds("2, 1,2,nope,0")).toEqual([2, 1]);
    expect(parseStudentDashboardEventIds(undefined)).toEqual([]);
    expect(serializeStudentDashboardEventIds([3, 1, 1, 0])).toBe("1,3");
  });
});

describe("filterStudentDashboardStudents", () => {
  it("includes everyone who attended an event in the range when no events are selected", () => {
    const matches = filterStudentDashboardStudents(students, events, {
      from: "2025-09-01",
      to: "2025-10-31",
      eventIds: [],
    });
    expect(matches.map((student) => student.id)).toEqual([2, 1, 4]);
  });

  it("limits the list to students who attended a selected event in the range", () => {
    const matches = filterStudentDashboardStudents(students, events, {
      from: "2025-09-01",
      to: "2025-10-31",
      eventIds: [1],
    });
    expect(matches.map((student) => student.id)).toEqual([1, 4]);
  });

  it("ignores selected events that fall outside the date range", () => {
    const matches = filterStudentDashboardStudents(students, events, {
      from: "2025-09-01",
      to: "2025-10-31",
      eventIds: [3],
    });
    expect(matches).toEqual([]);
  });

  it("returns nothing for an inverted date range", () => {
    const matches = filterStudentDashboardStudents(students, events, {
      from: "2025-12-01",
      to: "2025-09-01",
      eventIds: [],
    });
    expect(matches).toEqual([]);
  });
});

describe("student dashboard export", () => {
  it("writes the filtered students to a Students sheet", async () => {
    const matches = filterStudentDashboardStudents(students, events, {
      from: "2025-09-01",
      to: "2025-10-31",
      eventIds: [2],
    });
    const workbook = await buildStudentDashboardWorkbook(matches);
    const sheet = workbook.getWorksheet("Students");
    expect(sheet?.getRow(1).getCell(1).value).toBe("Name");
    expect(sheet?.getRow(1).getCell(5).value).toBe("Phone");
    expect(sheet?.getRow(2).getCell(1).value).toBe("Regina Carbajal");
    expect(sheet?.getRow(2).getCell(2).value).toBe("Female");
    expect(sheet?.getRow(2).getCell(3).value).toBe("Junior");
    expect(sheet?.getRow(2).getCell(4).value).toBe("regina@example.com");
    expect(sheet?.getRow(2).getCell(5).value).toBe("");
    expect(sheet?.getRow(3).getCell(1).value).toBe("Jayden Hawthorne");
    expect(sheet?.getRow(3).getCell(3).value).toBe("Freshman");
    expect(studentDashboardExportFilename("2025-09-01", "2025-10-31")).toBe(
      "Student-Dashboard-2025-09-01-to-2025-10-31.xlsx"
    );
  });
});
