import { db } from "@/lib/db";
import { attendances, events, students } from "../../../drizzle/schema";
import { eq } from "drizzle-orm";
import { primaryEngagementLabel } from "@/lib/dashboard-engagement";
import { formatDashboardDate, resolveDashboardDateRange } from "@/lib/dashboard-date-range";
import {
  defaultStudentListDateRange,
  studentListEventTypeOptions,
  type StudentListAttendance,
} from "@/lib/student-list";
import { getActiveDashboardView } from "@/server/dashboard-views";
import StudentsAllList from "./StudentsAllList";

export const dynamic = "force-dynamic";

export default async function StudentsPage() {
  const activeView = await getActiveDashboardView();
  const { from, to } = resolveDashboardDateRange(
    activeView ? { from: activeView.from, to: activeView.to } : {}
  );
  const initialRange = defaultStudentListDateRange(
    activeView ? { from: activeView.from, to: activeView.to } : null
  );

  const [allRows, attendanceRows, eventTypeRows] = await Promise.all([
    db.select().from(students).orderBy(students.firstName),
    db
      .select({
        studentId: attendances.studentId,
        eventType: events.type,
        startDate: events.startDate,
      })
      .from(attendances)
      .innerJoin(events, eq(attendances.eventId, events.id)),
    db.select({ type: events.type }).from(events).groupBy(events.type),
  ]);

  const attendancesByStudent = new Map<number, StudentListAttendance[]>();
  const countByStudent = new Map<number, number>();
  const typesByStudent = new Map<number, string[]>();
  for (const row of attendanceRows) {
    const eventDate = formatDashboardDate(row.startDate);
    const attended = attendancesByStudent.get(row.studentId) ?? [];
    attended.push({ eventType: row.eventType, eventDate });
    attendancesByStudent.set(row.studentId, attended);

    const startMs = row.startDate.getTime();
    if (startMs < from.getTime() || startMs > to.getTime()) continue;
    countByStudent.set(row.studentId, (countByStudent.get(row.studentId) ?? 0) + 1);
    if (row.eventType) {
      const types = typesByStudent.get(row.studentId) ?? [];
      types.push(row.eventType);
      typesByStudent.set(row.studentId, types);
    }
  }

  const listRows = allRows.map((s) => ({
    id: s.id,
    firstName: s.firstName,
    lastName: s.lastName,
    gender: s.gender,
    year: s.year,
    engagement: primaryEngagementLabel({
      courseMaterial: s.courseMaterial,
      attendanceCount: countByStudent.get(s.id) ?? 0,
      eventTypes: typesByStudent.get(s.id) ?? [],
      newsletter: s.newsletter,
    }),
    igHandle: s.igHandle,
    primaryContact: s.primaryContact,
    email: s.email,
    phone: s.phone,
    createdOn: formatDashboardDate(s.createdAt),
    attendances: attendancesByStudent.get(s.id) ?? [],
  }));

  const engagementColumnLabel = activeView
    ? `Engagement (${activeView.name})`
    : "Engagement";

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <StudentsAllList
        students={listRows}
        engagementColumnLabel={engagementColumnLabel}
        initialFrom={initialRange.from}
        initialTo={initialRange.to}
        eventTypeOptions={studentListEventTypeOptions(eventTypeRows.map((row) => row.type))}
      />
    </div>
  );
}
