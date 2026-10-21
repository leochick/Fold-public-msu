"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { downloadStudentListWorkbook } from "@/lib/student-list-export";
import {
  DEFAULT_STUDENT_LIST_COLUMNS,
  STUDENT_LIST_COLUMNS,
  filterStudentListRows,
  normalizeStudentListColumns,
  studentListCellValue,
  studentListColumnHeader,
  studentListColumnSummary,
  studentListDateRangeError,
  studentListEventTypeSummary,
  studentListName,
  toggleStudentListColumn,
  toggleStudentListEventType,
  type StudentListColumnId,
  type StudentListRow,
} from "@/lib/student-list";
import RowActions from "../RowActions";
import CheckboxDropdown from "./export/CheckboxDropdown";
import QuickAddStudents from "./QuickAddStudents";
import StudentEmailCell from "./StudentEmailCell";
import { deleteStudentAction } from "./actions";

export type { StudentListRow };

function EmptyValue() {
  return <span className="text-black/30 dark:text-white/30">—</span>;
}

export default function StudentsAllList({
  students,
  engagementColumnLabel = "Engagement",
  initialFrom,
  initialTo,
  eventTypeOptions,
}: {
  students: StudentListRow[];
  engagementColumnLabel?: string;
  initialFrom: string;
  initialTo: string;
  eventTypeOptions: string[];
}) {
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [eventTypes, setEventTypes] = useState<string[]>([]);
  const [columnIds, setColumnIds] = useState<StudentListColumnId[]>(DEFAULT_STUDENT_LIST_COLUMNS);
  const [emailDrafts, setEmailDrafts] = useState<Record<number, string>>({});
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const columns = useMemo(() => normalizeStudentListColumns(columnIds), [columnIds]);
  const rangeError = studentListDateRangeError(from, to);

  const roster = useMemo(
    () =>
      students.map((student) =>
        student.id in emailDrafts ? { ...student, email: emailDrafts[student.id] } : student
      ),
    [students, emailDrafts]
  );

  const filtered = useMemo(
    () => filterStudentListRows(roster, { query, from, to, eventTypes }),
    [roster, query, from, to, eventTypes]
  );

  const countLabel =
    filtered.length !== students.length
      ? `${filtered.length} of ${students.length}`
      : `${students.length} total`;

  async function handleExport() {
    if (rangeError || filtered.length === 0 || isExporting) return;
    setExportError(null);
    setIsExporting(true);
    try {
      await downloadStudentListWorkbook({
        students: filtered,
        columns,
        engagementColumnLabel,
      });
    } catch (error) {
      setExportError(error instanceof Error ? error.message : "Export failed");
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-2xl font-semibold">Students</h1>
        <div className="flex flex-col items-end gap-1">
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="btn btn-ghost disabled:opacity-50"
              onClick={() => void handleExport()}
              disabled={Boolean(rangeError) || filtered.length === 0 || isExporting}
            >
              {isExporting ? "Exporting…" : "Export"}
            </button>
            <Link href="/students/new" className="btn-primary">
              + New student
            </Link>
          </div>
          {exportError && <p className="text-xs text-red-600 dark:text-red-400">{exportError}</p>}
        </div>
      </div>

      <QuickAddStudents />

      <div className="card space-y-4">
        <h2 className="text-sm font-semibold">Controls</h2>
        <div className="flex items-center gap-3">
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name or IG…"
            className="input flex-1"
            aria-label="Search students"
          />
          {students.length > 0 && (
            <span className="shrink-0 whitespace-nowrap text-sm text-black/60">{countLabel}</span>
          )}
        </div>

        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,11rem)_minmax(0,11rem)_minmax(12rem,1fr)_minmax(14rem,1.2fr)]">
          <div>
            <label htmlFor="students-from" className="label mb-1 block">
              Start date
            </label>
            <input
              id="students-from"
              type="date"
              className="input"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="students-to" className="label mb-1 block">
              End date
            </label>
            <input
              id="students-to"
              type="date"
              className="input"
              value={to}
              onChange={(event) => setTo(event.target.value)}
            />
          </div>
          <CheckboxDropdown
            label="Event type"
            summary={studentListEventTypeSummary(eventTypes)}
            className="w-full"
          >
            {eventTypeOptions.length === 0 ? (
              <p className="px-1 py-2 text-xs text-black/50 dark:text-white/50">No event types yet.</p>
            ) : (
              eventTypeOptions.map((type) => (
                <label
                  key={type}
                  className="flex cursor-pointer items-center gap-2 rounded px-1 py-1.5 text-sm hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded accent-accent"
                    checked={eventTypes.includes(type)}
                    onChange={() =>
                      setEventTypes((current) => toggleStudentListEventType(current, type))
                    }
                  />
                  <span className="truncate">{type}</span>
                </label>
              ))
            )}
          </CheckboxDropdown>
          <CheckboxDropdown
            label="Columns"
            summary={studentListColumnSummary(columns)}
            className="w-full"
          >
            {STUDENT_LIST_COLUMNS.map((column) => (
              <label
                key={column.id}
                className="flex cursor-pointer items-center gap-2 rounded px-1 py-1.5 text-sm hover:bg-black/5 dark:hover:bg-white/5"
              >
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded accent-accent"
                  checked={columns.includes(column.id)}
                  disabled={column.required}
                  aria-disabled={column.required || undefined}
                  title={column.required ? "Name is always shown" : undefined}
                  onChange={() =>
                    setColumnIds((current) => toggleStudentListColumn(current, column.id))
                  }
                />
                <span>
                  {column.label}
                  {column.required && (
                    <span className="ml-2 text-xs text-black/40 dark:text-white/40">Required</span>
                  )}
                </span>
              </label>
            ))}
          </CheckboxDropdown>
        </div>

        {rangeError ? (
          <p className="text-xs text-red-600 dark:text-red-400">{rangeError}</p>
        ) : (
          <p className="text-xs text-black/50 dark:text-white/50">
            Dates start as the current semester through today. A student is included when they
            attended any event in that range, including people who started attending earlier.
            Event types keep only students who attended one of those types in the same dates.
          </p>
        )}
      </div>

      <div className="card overflow-x-auto">
        <table>
          <thead>
            <tr>
              {columns.map((columnId) => (
                <th key={columnId}>{studentListColumnHeader(columnId, engagementColumnLabel)}</th>
              ))}
              <th></th>
            </tr>
          </thead>
          <tbody>
            {students.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 1} className="py-8 text-center text-black/50">
                  No students yet. Use Quick Add above or{" "}
                  <Link className="underline" href="/students/new">
                    add one manually
                  </Link>
                  .
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 1} className="py-8 text-center text-black/50">
                  {rangeError
                    ? "Choose a start date on or before the end date."
                    : "No students match these controls."}
                </td>
              </tr>
            ) : (
              filtered.map((student) => (
                <tr key={student.id} className="hover:bg-black/5 dark:hover:bg-white/5">
                  {columns.map((columnId) => (
                    <td key={columnId}>
                      {columnId === "name" ? (
                        <Link
                          href={`/students/${student.id}`}
                          className="font-medium hover:underline"
                        >
                          {studentListName(student)}
                        </Link>
                      ) : columnId === "email" ? (
                        <StudentEmailCell
                          studentId={student.id}
                          name={studentListName(student)}
                          value={student.email ?? ""}
                          onValueChange={(value) =>
                            setEmailDrafts((current) => ({ ...current, [student.id]: value }))
                          }
                        />
                      ) : (
                        studentListCellValue(student, columnId) || <EmptyValue />
                      )}
                    </td>
                  ))}
                  <td className="text-right">
                    <RowActions
                      id={student.id}
                      deleteAction={deleteStudentAction}
                      confirmMessage={`Delete ${studentListName(student)}? This also removes their attendance history. This can't be undone.`}
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
