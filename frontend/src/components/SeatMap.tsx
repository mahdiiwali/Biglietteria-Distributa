// ============================================================
// SeatMap Component — Interactive seat selection grid
// ============================================================
import { useMemo } from 'react';
import type { Seat, SeatStatus } from '../types';

interface Props {
  seats: Seat[];
  selectedSeatId: string | null;
  currentUserId: string | null;
  onSeatClick: (seat: Seat) => void;
  disabled?: boolean;
}

interface SeatRow {
  label: string;
  seats: Seat[];
}

export default function SeatMap({ seats, selectedSeatId, currentUserId, onSeatClick, disabled }: Props) {
  // Group seats by row
  const rows: SeatRow[] = useMemo(() => {
    const rowMap = new Map<string, Seat[]>();
    seats.forEach((seat) => {
      if (!rowMap.has(seat.row_label)) {
        rowMap.set(seat.row_label, []);
      }
      rowMap.get(seat.row_label)!.push(seat);
    });

    // Sort rows alphabetically, seats by number
    return Array.from(rowMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([label, rowSeats]) => ({
        label,
        seats: rowSeats.sort((a, b) => a.seat_number - b.seat_number),
      }));
  }, [seats]);

  const getSeatClass = (seat: Seat): string => {
    if (seat.id === selectedSeatId) return 'seat seat--selected';
    if (seat.status === 'SOLD') return 'seat seat--sold';
    if (seat.status === 'LOCKED') {
      if (seat.locked_by === currentUserId) return 'seat seat--locked-by-me';
      return 'seat seat--locked';
    }
    return 'seat seat--available';
  };

  const isSeatClickable = (seat: Seat): boolean => {
    if (disabled) return false;
    if (seat.id === selectedSeatId) return true; // Can deselect
    if (seat.status === 'AVAILABLE') return true;
    if (seat.status === 'LOCKED' && seat.locked_by === currentUserId) return true;
    return false;
  };

  const getSeatTooltip = (seat: Seat): string => {
    const label = `${seat.row_label}${seat.seat_number}`;
    const statusMap: Record<SeatStatus, string> = {
      AVAILABLE: `${label} — Disponibile`,
      LOCKED: seat.locked_by === currentUserId
        ? `${label} — Bloccato da te`
        : `${label} — In fase di acquisto`,
      SOLD: `${label} — Venduto`,
    };
    return statusMap[seat.status];
  };

  return (
    <div className="seat-map" id="seat-map">
      {/* Stage indicator */}
      <div className="seat-map__stage">🎭 Palcoscenico</div>

      {/* Seat grid */}
      {rows.map((row) => (
        <div key={row.label} className="seat-map__row">
          <span className="seat-map__row-label">{row.label}</span>
          {row.seats.map((seat) => (
            <button
              key={seat.id}
              className={getSeatClass(seat)}
              onClick={() => isSeatClickable(seat) && onSeatClick(seat)}
              disabled={!isSeatClickable(seat)}
              title={getSeatTooltip(seat)}
              id={`seat-${seat.row_label}${seat.seat_number}`}
              aria-label={getSeatTooltip(seat)}
            >
              {seat.seat_number}
            </button>
          ))}
          <span className="seat-map__row-label">{row.label}</span>
        </div>
      ))}

      {/* Legend */}
      <div className="seat-legend">
        <div className="seat-legend__item">
          <div className="seat-legend__dot seat-legend__dot--available" />
          <span>Disponibile</span>
        </div>
        <div className="seat-legend__item">
          <div className="seat-legend__dot seat-legend__dot--locked" />
          <span>In fase di acquisto</span>
        </div>
        <div className="seat-legend__item">
          <div className="seat-legend__dot seat-legend__dot--sold" />
          <span>Venduto</span>
        </div>
        <div className="seat-legend__item">
          <div className="seat-legend__dot seat-legend__dot--selected" />
          <span>Selezionato</span>
        </div>
      </div>
    </div>
  );
}
