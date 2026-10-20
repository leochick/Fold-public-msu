"use client";

import { useRef, useState, useTransition } from "react";
import { updateStudentEmailAction } from "./actions";

export default function StudentEmailCell({
  studentId,
  value,
  name,
  onValueChange,
}: {
  studentId: number;
  value: string;
  name: string;
  onValueChange: (value: string) => void;
}) {
  const saved = useRef(value);
  const skipCommit = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function commit(nextRaw: string) {
    const next = nextRaw.trim();
    if (next !== nextRaw) onValueChange(next);
    if (next === saved.current.trim()) return;

    const previous = saved.current;
    saved.current = next;
    setError(null);
    startTransition(async () => {
      try {
        await updateStudentEmailAction(studentId, next);
      } catch (err) {
        saved.current = previous;
        onValueChange(previous);
        setError(err instanceof Error ? err.message : "Could not save email");
      }
    });
  }

  return (
    <div className="min-w-[14rem]">
      <input
        type="email"
        className={`input py-1 px-2 ${isPending ? "opacity-60" : ""}`}
        value={value}
        autoComplete="off"
        aria-label={`Email for ${name}`}
        onChange={(event) => onValueChange(event.target.value)}
        onBlur={(event) => {
          if (skipCommit.current) {
            skipCommit.current = false;
            return;
          }
          commit(event.target.value);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            event.currentTarget.blur();
          }
          if (event.key === "Escape") {
            event.preventDefault();
            skipCommit.current = true;
            onValueChange(saved.current);
            event.currentTarget.blur();
          }
        }}
      />
      {error && (
        <p className="mt-1 text-xs text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
