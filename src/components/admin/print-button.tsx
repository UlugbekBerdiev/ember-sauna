"use client";

export function PrintButton({ label = "Print" }: { label?: string }) {
  return (
    <button className="button button-outline" type="button" onClick={() => window.print()}>
      {label}
    </button>
  );
}
