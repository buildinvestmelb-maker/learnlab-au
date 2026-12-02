"use client";

export function PrintButton() {
  return (
    <button
      type="button"
      className="ll-btn ll-btn-primary ll-btn-sm"
      onClick={() => window.print()}
    >
      Print / Save as PDF
    </button>
  );
}
