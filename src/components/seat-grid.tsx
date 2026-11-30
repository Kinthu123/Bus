"use client";

interface SeatGridProps {
  seatCount: number;
  taken: number[];
  selected: number | null;
  onSelect: (seat: number) => void;
}

/**
 * Bus style seat picker (spec 0003, AC-6): rows of 2 + aisle + 2, numbered 1..seatCount.
 * Taken seats are disabled; the selected seat is highlighted; every seat is a labelled button.
 */
export function SeatGrid({ seatCount, taken, selected, onSelect }: SeatGridProps) {
  const takenSet = new Set(taken);
  const seats = Array.from({ length: seatCount }, (_, i) => i + 1);
  const rows: number[][] = [];
  for (let i = 0; i < seats.length; i += 4) rows.push(seats.slice(i, i + 4));

  function seatButton(seat: number) {
    const isTaken = takenSet.has(seat);
    const isSelected = selected === seat;
    const state = isTaken ? "taken" : isSelected ? "selected" : "available";
    return (
      <button
        key={seat}
        type="button"
        disabled={isTaken}
        onClick={() => onSelect(seat)}
        aria-pressed={isSelected}
        aria-label={`Seat ${seat}, ${state}`}
        className={`flex size-11 items-center justify-center rounded-lg border text-sm font-semibold transition-colors ${
          isTaken
            ? "cursor-not-allowed border-slate-200 bg-slate-200 text-slate-400 line-through"
            : isSelected
              ? "border-brand-700 bg-brand-600 text-white shadow-sm"
              : "border-slate-300 bg-white text-slate-700 hover:border-brand-600 hover:bg-brand-50"
        }`}
      >
        {seat}
      </button>
    );
  }

  return (
    <div className="inline-block rounded-[var(--radius-card)] border border-slate-200 bg-slate-50 p-4">
      <div className="mb-3 flex items-center justify-between text-xs font-medium text-slate-500">
        <span>Front</span>
        <span className="rounded bg-slate-200 px-2 py-0.5">Driver</span>
      </div>
      <div role="group" aria-label="Seat map" className="space-y-2">
        {rows.map((row, idx) => (
          <div key={idx} className="flex items-center gap-2">
            {row.slice(0, 2).map(seatButton)}
            <span className="w-6" aria-hidden="true" />
            {row.slice(2, 4).map(seatButton)}
          </div>
        ))}
      </div>
      <ul className="mt-4 flex flex-wrap gap-4 text-xs text-slate-600">
        <li className="flex items-center gap-1.5">
          <span className="size-3 rounded border border-slate-300 bg-white" aria-hidden="true" /> Available
        </li>
        <li className="flex items-center gap-1.5">
          <span className="size-3 rounded bg-brand-600" aria-hidden="true" /> Selected
        </li>
        <li className="flex items-center gap-1.5">
          <span className="size-3 rounded bg-slate-200" aria-hidden="true" /> Taken
        </li>
      </ul>
    </div>
  );
}
