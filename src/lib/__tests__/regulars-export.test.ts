import { describe, expect, it } from "vitest";
import {
  buildRegularsExportRows,
  buildRegularsWorkbook,
  regularsExportFilename,
  REGULARS_EXPORT_HEADERS,
  type RegularsExportInput,
} from "@/lib/regulars-export";
import type { RegularsEvent, RegularsStudent } from "@/lib/regulars";

const students: RegularsStudent[] = [
  {
    id: 1,
    firstName: "Alex",
    lastName: "Kim",
    gender: "M",
    year: "freshman",
    christian: "christian",
    email: " alex@example.com ",
    phone: "517-555-0101",
  },
  {
    id: 2,
    firstName: "Jordan",
    lastName: "Lee",
    gender: "F",
    year: "senior",
    christian: "non-christian",
    email: "jordan@example.com",
    phone: null,
  },
  {
    id: 3,
    firstName: "Sam",
    lastName: null,
    gender: null,
    year: "grad",
    christian: null,
    email: null,
    phone: "  ",
  },
];

const events: RegularsEvent[] = [
  { id: 10, name: "Weekly B", type: "Weekly", startDate: "2026-02-08T00:00:00.000Z" },
  { id: 11, name: "Social", type: "Social", startDate: "2026-02-01T00:00:00.000Z" },
  { id: 12, name: "Weekly A", type: "Weekly", startDate: "2026-02-01T00:00:00.000Z" },
  { id: 13, name: "Unassigned night", type: null, startDate: "2026-01-15T00:00:00.000Z" },
];

function input(overrides: Partial<RegularsExportInput> = {}): RegularsExportInput {
  return {
    semesterName: "Spring 2026",
    containers: [
      { title: "Weekly", eventIds: [12, 10] },
      { title: "Social", eventIds: [11] },
    ],
    students,
    events,
    attendances: [
      { studentId: 1, eventId: 12 },
      { studentId: 1, eventId: 10 },
      { studentId: 1, eventId: 10 },
      { studentId: 1, eventId: 13 },
      { studentId: 2, eventId: 10 },
      { studentId: 2, eventId: 11 },
      { studentId: 3, eventId: 11 },
    ],
    minimum: 2,
    ...overrides,
  };
}

describe("buildRegularsExportRows", () => {
  it("keeps students who meet the minimum in a container and lists every event they attended", () => {
    expect(buildRegularsExportRows(input())).toEqual([
      {
        name: "Alex Kim",
        year: "Freshman",
        gender: "Male",
        email: "alex@example.com",
        phone: "517-555-0101",
        eventsShownUpTo: "Unassigned night, Weekly A, Weekly B",
      },
    ]);
  });

  it("drops a student who is short of the minimum in every container", () => {
    const rows = buildRegularsExportRows(input({ minimum: 2 }));
    expect(rows.map((row) => row.name)).not.toContain("Jordan Lee");
  });

  it("includes a student once when they qualify in more than one container", () => {
    const rows = buildRegularsExportRows(
      input({
        minimum: 1,
        containers: [
          { title: "Weekly", eventIds: [12, 10] },
          { title: "Social", eventIds: [11] },
        ],
      })
    );
    expect(rows.map((row) => row.name)).toEqual(["Alex Kim", "Jordan Lee", "Sam"]);
    expect(rows.find((row) => row.name === "Jordan Lee")?.eventsShownUpTo).toBe("Social, Weekly B");
  });

  it("exports nobody when no containers have events", () => {
    expect(buildRegularsExportRows(input({ containers: [{ title: "Empty", eventIds: [] }] }))).toEqual(
      []
    );
  });

  it("uses the minimum that is currently applied", () => {
    const rows = buildRegularsExportRows(input({ minimum: 1 }));
    expect(rows.map((row) => row.name)).toEqual(["Alex Kim", "Jordan Lee", "Sam"]);
  });
});

describe("buildRegularsWorkbook", () => {
  it("writes the regulars columns in order", async () => {
    const workbook = await buildRegularsWorkbook(input());
    const sheet = workbook.getWorksheet("Regulars");
    expect(REGULARS_EXPORT_HEADERS.map((_, index) => sheet?.getRow(1).getCell(index + 1).value)).toEqual(
      [...REGULARS_EXPORT_HEADERS]
    );
    expect(sheet?.getRow(2).getCell(1).value).toBe("Alex Kim");
    expect(sheet?.getRow(2).getCell(4).value).toBe("alex@example.com");
    expect(sheet?.getRow(2).getCell(5).value).toBe("517-555-0101");
    expect(sheet?.getRow(2).getCell(6).value).toBe("Unassigned night, Weekly A, Weekly B");
    expect(regularsExportFilename("Spring 2026", new Date("2026-10-30T12:00:00.000Z"))).toBe(
      "Regulars-Spring-2026-2026-10-30.xlsx"
    );
  });
});
