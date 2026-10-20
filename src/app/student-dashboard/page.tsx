import { resolveDashboardDateRange } from "@/lib/dashboard-date-range";
import { parseStudentDashboardEventIds } from "@/lib/student-dashboard";
import { getSemestersContext } from "@/server/dashboard-views";
import { listStudentDashboardData } from "@/server/student-dashboard";
import StudentDashboardTool from "./StudentDashboardTool";

export const dynamic = "force-dynamic";

export default async function StudentDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; events?: string }>;
}) {
  const sp = await searchParams;
  const { active } = await getSemestersContext();
  const fallback = resolveDashboardDateRange(
    active ? { from: active.from, to: active.to } : {}
  );
  const from = sp.from && /^\d{4}-\d{2}-\d{2}$/.test(sp.from) ? sp.from : fallback.fromStr;
  const to = sp.to && /^\d{4}-\d{2}-\d{2}$/.test(sp.to) ? sp.to : fallback.toStr;
  const { events, students } = await listStudentDashboardData();

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Student Dashboard</h1>
        <p className="mt-1 text-sm text-black/60 dark:text-white/60">
          Students who attended an event in the selected dates. Filters start with{" "}
          {active ? active.name : "the last 30 days"}.
        </p>
      </div>
      <StudentDashboardTool
        events={events}
        students={students}
        initialFrom={from}
        initialTo={to}
        initialEventIds={parseStudentDashboardEventIds(sp.events)}
      />
    </div>
  );
}
