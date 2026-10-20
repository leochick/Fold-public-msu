import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { formatDashboardDate } from "@/lib/dashboard-date-range";
import {
  asStudentDashboardGender,
  asStudentDashboardYear,
  type StudentDashboardEvent,
  type StudentDashboardStudent,
} from "@/lib/student-dashboard";
import { attendances, events, students } from "../../drizzle/schema";

export async function listStudentDashboardData(): Promise<{
  events: StudentDashboardEvent[];
  students: StudentDashboardStudent[];
}> {
  const [eventRows, attendanceRows] = await Promise.all([
    db
      .select({
        id: events.id,
        name: events.name,
        startDate: events.startDate,
      })
      .from(events)
      .orderBy(desc(events.startDate), desc(events.id)),
    db
      .select({
        studentId: students.id,
        firstName: students.firstName,
        lastName: students.lastName,
        gender: students.gender,
        year: students.year,
        email: students.email,
        phone: students.phone,
        eventId: attendances.eventId,
      })
      .from(attendances)
      .innerJoin(students, eq(students.id, attendances.studentId)),
  ]);

  const byStudent = new Map<number, StudentDashboardStudent>();
  for (const row of attendanceRows) {
    let student = byStudent.get(row.studentId);
    if (!student) {
      student = {
        id: row.studentId,
        firstName: row.firstName,
        lastName: row.lastName,
        gender: asStudentDashboardGender(row.gender),
        year: asStudentDashboardYear(row.year),
        email: row.email,
        phone: row.phone,
        attendedEventIds: [],
      };
      byStudent.set(row.studentId, student);
    }
    if (!student.attendedEventIds.includes(row.eventId)) {
      student.attendedEventIds.push(row.eventId);
    }
  }

  return {
    events: eventRows.map((row) => ({
      id: row.id,
      name: row.name,
      startDate: formatDashboardDate(row.startDate),
    })),
    students: [...byStudent.values()],
  };
}
