"use client";

import { useEffect, useId, useRef, useState } from "react";
import { formatClock } from "@/lib/booking-time";

type BookingTimeSelectProps = {
  id: string;
  value: string;
  options: string[];
  disabled?: boolean;
  required?: boolean;
  emptyLabel?: string;
  onChange: (value: string) => void;
};

export function BookingTimeSelect({
  id,
  value,
  options,
  disabled = false,
  required = false,
  emptyLabel = "Select a time",
  onChange,
}: BookingTimeSelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const entries = [{ value: "", label: emptyLabel }, ...options.map((time) => ({ value: time, label: formatClock(time) }))];

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const listOpen = open && !disabled;

  function choose(next: string) {
    onChange(next);
    setOpen(false);
  }

  return (
    <div className={`booking-time-select${listOpen ? " is-open" : ""}`} ref={rootRef}>
      <select
        className="input booking-time-select-control"
        id={id}
        value={value}
        required={required}
        disabled={disabled}
        aria-expanded={listOpen}
        aria-controls={listOpen ? listId : undefined}
        onChange={(event) => onChange(event.target.value)}
        onMouseDown={(event) => {
          if (disabled) return;
          event.preventDefault();
          setOpen((current) => !current);
        }}
        onKeyDown={(event) => {
          if (disabled) return;
          if (event.key === "Escape") {
            setOpen(false);
            return;
          }
          if (event.key === "Enter" || event.key === " " || event.key === "ArrowDown") {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        {entries.map((entry) => (
          <option value={entry.value} key={entry.value || "empty"}>
            {entry.label}
          </option>
        ))}
      </select>

      {listOpen && (
        <ul className="booking-time-select-list" id={listId} role="listbox">
          {entries.map((entry) => {
            const selected = entry.value === value;
            return (
              <li key={entry.value || "empty"} role="presentation">
                <button
                  type="button"
                  role="option"
                  className={`booking-time-select-option${selected ? " is-selected" : ""}`}
                  aria-selected={selected}
                  onClick={() => choose(entry.value)}
                >
                  {entry.label}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
