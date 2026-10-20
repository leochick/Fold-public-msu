"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { formatDashboardDateLabel, parseDashboardDateStart } from "@/lib/dashboard-date-range";
import { downloadStudentDashboardWorkbook } from "@/lib/student-dashboard-export";
import {
  filterStudentDashboardStudents,
  isValidStudentDashboardRange,
  serializeStudentDashboardEventIds,
  studentDashboardGenderLabel,
  studentDashboardName,
  studentDashboardYearLabel,
  type StudentDashboardEvent,
  type StudentDashboardStudent,
} from "@/lib/student-dashboard";

function rangeLabel(from: string, to: string): string | null {
  const start = parseDashboardDateStart(from);
  const end = parseDashboardDateStart(to);
  if (!start || !end) return null;
  return `${formatDashboardDateLabel(start)} – ${formatDashboardDateLabel(end)}`;
}

function eventDateLabel(startDate: string): string {
  const parsed = parseDashboardDateStart(startDate);
  return parsed ? formatDashboardDateLabel(parsed) : startDate;
}

export default function StudentDashboardTool({
  events,
  students,
  initialFrom,
  initialTo,
  initialEventIds,
}: {
  events: StudentDashboardEvent[];
  students: StudentDashboardStudent[];
  initialFrom: string;
  initialTo: string;
  initialEventIds: number[];
}) {
  const knownEventIds = useMemo(() => new Set(events.map((event) => event.id)), [events]);
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [eventIds, setEventIds] = useState(() =>
    initialEventIds.filter((id) => knownEventIds.has(id))
  );
  const [eventQuery, setEventQuery] = useState("");
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const rangeOk = isValidStudentDashboardRange(from, to);

  useEffect(() => {
    const params = new URLSearchParams();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    const selected = serializeStudentDashboardEventIds(eventIds);
    if (selected) params.set("events", selected);
    const next = `/student-dashboard?${params.toString()}`;
    const current = `${window.location.pathname}${window.location.search}`;
    if (current !== next) window.history.replaceState(null, "", next);
  }, [from, to, eventIds]);

  const matches = useMemo(
    () => filterStudentDashboardStudents(students, events, { from, to, eventIds }),
    [students, events, from, to, eventIds]
  );

  const dates = rangeLabel(from, to);
  const normalizedQuery = eventQuery.trim().toLowerCase();
  const visibleEvents = useMemo(() => {
    if (!normalizedQuery) return events;
    return events.filter((event) => {
      const haystack = `${event.name} ${eventDateLabel(event.startDate)}`.toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [events, normalizedQuery]);

  const selectedOutsideRange = useMemo(() => {
    if (!rangeOk || eventIds.length === 0) return 0;
    const selected = new Set(eventIds);
    return events.filter(
      (event) => selected.has(event.id) && (event.startDate < from || event.startDate > to)
    ).length;
  }, [events, eventIds, from, to, rangeOk]);

  function toggleEvent(eventId: number) {
    setEventIds((current) =>
      current.includes(eventId) ? current.filter((id) => id !== eventId) : [...current, eventId]
    );
  }

  async function handleExport() {
    if (!rangeOk || matches.length === 0 || isExporting) return;
    setExportError(null);
    setIsExporting(true);
    try {
      await downloadStudentDashboardWorkbook(matches, from, to);
    } catch (error) {
      setExportError(error instanceof Error ? error.message : "Export failed");
    } finally {
      setIsExporting(false);
    }
  }

  const filterCaption =
    eventIds.length === 0
      ? "All events in this date range"
      : `${eventIds.length} event${eventIds.length === 1 ? "" : "s"} selected`;

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
      <form
        className="card space-y-4 lg:sticky lg:top-4"
        onSubmit={(event) => event.preventDefault()}
      >
        <h2 className="text-sm font-semibold">Filters</h2>

        <div>
          <label htmlFor="student-dashboard-from" className="label mb-1 block">
            Start date
          </label>
          <input
            id="student-dashboard-from"
            type="date"
            className="input"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
          />
        </div>

        <div>
          <label htmlFor="student-dashboard-to" className="label mb-1 block">
            End date
          </label>
          <input
            id="student-dashboard-to"
            type="date"
            className="input"
            value={to}
            onChange={(event) => setTo(event.target.value)}
          />
        </div>

        <fieldset>
          <legend className="label mb-2 block">Events</legend>
          <input
            type="search"
            value={eventQuery}
            onChange={(event) => setEventQuery(event.target.value)}
            placeholder="Search events"
            className="input mb-2"
            aria-label="Search events"
          />
          <div className="mb-2 flex items-center justify-between gap-2 text-xs text-black/50 dark:text-white/50">
            <span>{filterCaption}</span>
            {eventIds.length > 0 && (
              <button
                type="button"
                className="hover:underline"
                onClick={() => setEventIds([])}
              >
                Clear
              </button>
            )}
          </div>
          {events.length === 0 ? (
            <p className="text-sm text-black/50 dark:text-white/50">No events yet.</p>
          ) : visibleEvents.length === 0 ? (
            <p className="text-sm text-black/50 dark:text-white/50">No events match that search.</p>
          ) : (
            <div className="max-h-64 space-y-0.5 overflow-y-auto rounded-lg border border-black/10 bg-black/5 p-1 dark:border-white/10 dark:bg-black/20">
              {visibleEvents.map((event) => {
                const inRange = rangeOk && event.startDate >= from && event.startDate <= to;
                return (
                  <label
                    key={event.id}
                    className="flex cursor-pointer items-start gap-2 rounded p-2 text-sm hover:bg-black/5 dark:hover:bg-white/5"
                  >
                    <input
                      type="checkbox"
                      className="mt-0.5 h-4 w-4 rounded accent-accent"
                      checked={eventIds.includes(event.id)}
                      onChange={() => toggleEvent(event.id)}
                    />
                    <span className={`min-w-0 flex-1 ${inRange ? "" : "opacity-60"}`}>
                      <span className="block truncate" title={event.name}>
                        {event.name}
                      </span>
                      <span className="text-xs text-black/40 dark:text-white/40">
                        {eventDateLabel(event.startDate)}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          )}
          {selectedOutsideRange > 0 && (
            <p className="mt-2 text-xs text-black/50 dark:text-white/50">
              {selectedOutsideRange === 1
                ? "1 selected event is outside this date range and is not included."
                : `${selectedOutsideRange} selected events are outside this date range and are not included.`}
            </p>
          )}
        </fieldset>

        {!rangeOk && (
          <p className="text-xs text-red-600 dark:text-red-400">
            Start date must be on or before the end date.
          </p>
        )}
      </form>

      <div className="card min-w-0 overflow-x-auto">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">Students</h2>
            <p className="mt-1 text-xs text-black/50 dark:text-white/50">
              {dates ? `${filterCaption}, ${dates}` : filterCaption}
              {rangeOk ? ` · ${matches.length}` : ""}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <button
              type="button"
              className="btn btn-ghost shrink-0"
              onClick={handleExport}
              disabled={!rangeOk || matches.length === 0 || isExporting}
            >
              {isExporting ? "Exporting…" : "Export to .xlsx"}
            </button>
            {exportError && (
              <p className="text-xs text-red-600 dark:text-red-400">{exportError}</p>
            )}
          </div>
        </div>

        {!rangeOk ? (
          <p className="py-6 text-center text-sm text-black/50 dark:text-white/50">
            Choose a start date on or before the end date.
          </p>
        ) : matches.length === 0 ? (
          <p className="py-6 text-center text-sm text-black/50 dark:text-white/50">
            {eventIds.length > 0
              ? "No students attended the selected events in this range."
              : "No students attended an event in this range."}
          </p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Gender</th>
                <th>Year</th>
                <th>Email</th>
                <th>Phone</th>
              </tr>
            </thead>
            <tbody>
              {matches.map((student) => {
                const gender = studentDashboardGenderLabel(student.gender);
                const year = studentDashboardYearLabel(student.year);
                return (
                  <tr key={student.id} className="hover:bg-black/5 dark:hover:bg-white/5">
                    <td>
                      <Link href={`/students/${student.id}`} className="font-medium hover:underline">
                        {studentDashboardName(student)}
                      </Link>
                    </td>
                    <td>{gender || <span className="text-black/30 dark:text-white/30">—</span>}</td>
                    <td>{year || <span className="text-black/30 dark:text-white/30">—</span>}</td>
                    <td>
                      {student.email?.trim() ? (
                        student.email
                      ) : (
                        <span className="text-black/30 dark:text-white/30">—</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap">
                      {student.phone?.trim() ? (
                        student.phone
                      ) : (
                        <span className="text-black/30 dark:text-white/30">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
