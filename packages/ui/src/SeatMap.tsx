import * as React from 'react';

export interface Seat {
  seatNo: string;
  row: number;
  col: number;
  isAisle: boolean;
  status: 'AVAILABLE' | 'HELD' | 'SOLD' | 'BLOCKED' | 'RELEASED';
  gender: 'EMPTY' | 'MALE' | 'FEMALE';
}

export interface SeatMapProps {
  layoutType: 'L2P1' | 'L2P2';
  seats: Seat[];
  selectedSeats: string[];
  onSeatClick: (seatNo: string) => void;
  className?: string;
}

export const SeatMap: React.FC<SeatMapProps> = ({
  layoutType,
  seats,
  selectedSeats,
  onSeatClick,
  className = '',
}) => {
  // Sort seats by row and then column
  const sortedSeats = React.useMemo(() => {
    return [...seats].sort((a, b) => {
      if (a.row !== b.row) return a.row - b.row;
      return a.col - b.col;
    });
  }, [seats]);

  const maxRow = React.useMemo(() => {
    return Math.max(...seats.map((s) => s.row), 1);
  }, [seats]);

  const colsCount = layoutType === 'L2P1' ? 4 : 5;

  // Group seats by row for easier rendering
  const rows = React.useMemo(() => {
    const grid: (Seat | null)[][] = Array.from({ length: maxRow }, () =>
      Array.from({ length: colsCount }, () => null)
    );

    seats.forEach((seat) => {
      // Adjust row/col index to 0-based
      const rIdx = seat.row - 1;
      const cIdx = seat.col - 1;
      if (rIdx >= 0 && rIdx < maxRow && cIdx >= 0 && cIdx < colsCount) {
        grid[rIdx]![cIdx] = seat;
      }
    });

    return grid;
  }, [seats, maxRow, colsCount]);

  const getSeatColor = (seat: Seat) => {
    const isSelected = selectedSeats.includes(seat.seatNo);
    if (isSelected) {
      return 'bg-indigo-600 border-indigo-700 text-white hover:bg-indigo-700 shadow-md transform -translate-y-0.5 scale-105';
    }

    switch (seat.status) {
      case 'SOLD':
      case 'HELD':
        if (seat.gender === 'MALE') {
          return 'bg-blue-100 border-blue-300 text-blue-700 cursor-not-allowed';
        } else if (seat.gender === 'FEMALE') {
          return 'bg-pink-100 border-pink-300 text-pink-700 cursor-not-allowed';
        }
        return 'bg-gray-200 border-gray-300 text-gray-500 cursor-not-allowed';
      case 'BLOCKED':
        return 'bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed line-through';
      case 'AVAILABLE':
      default:
        return 'bg-white border-gray-300 text-gray-700 hover:border-indigo-500 hover:bg-indigo-50 hover:shadow';
    }
  };

  return (
    <div className={`flex flex-col items-center p-6 bg-gray-50 rounded-2xl border border-gray-100 shadow-sm ${className}`}>
      {/* Bus Body */}
      <div className="relative w-full max-w-sm bg-white rounded-3xl border-4 border-gray-300 shadow-lg p-4 pt-16 pb-8 overflow-hidden">
        {/* Front Glass / Cockpit */}
        <div className="absolute top-0 left-0 right-0 h-10 bg-gradient-to-b from-gray-700 to-gray-800 flex items-center justify-between px-6 border-b-2 border-gray-900">
          {/* Lights */}
          <div className="w-4 h-1.5 bg-yellow-300 rounded-full animate-pulse"></div>
          {/* Driver Steering wheel icon */}
          <div className="text-gray-400">
            <svg
              className="w-6 h-6 animate-spin-slow"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
          </div>
          <div className="w-4 h-1.5 bg-yellow-300 rounded-full animate-pulse"></div>
        </div>

        {/* Dashboard Indicator */}
        <div className="w-full flex items-center justify-between text-xs text-gray-400 font-medium px-2 mb-4 border-b border-gray-100 pb-2">
          <span>ÖN / FRONT</span>
          <span>ŞOFÖR</span>
        </div>

        {/* Grid Container */}
        <div className="grid gap-3 select-none" style={{ gridTemplateColumns: `repeat(${colsCount}, minmax(0, 1fr))` }}>
          {rows.map((rowSeats, rIdx) => (
            <React.Fragment key={`row-${rIdx}`}>
              {rowSeats.map((seat, cIdx) => {
                // If it is an aisle (no seat defined here)
                if (!seat) {
                  return <div key={`empty-${rIdx}-${cIdx}`} className="h-10" />;
                }

                const isSelected = selectedSeats.includes(seat.seatNo);
                const isClickable = seat.status === 'AVAILABLE' || isSelected;

                return (
                  <button
                    key={seat.seatNo}
                    disabled={!isClickable}
                    onClick={() => onSeatClick(seat.seatNo)}
                    className={`h-10 rounded-xl border flex flex-col items-center justify-center font-bold text-xs transition-all duration-200 outline-none focus:ring-2 focus:ring-offset-1 focus:ring-indigo-500 ${getSeatColor(
                      seat
                    )}`}
                    title={`Koltuk ${seat.seatNo} - ${seat.status}`}
                  >
                    <span>{seat.seatNo}</span>
                    {seat.gender !== 'EMPTY' && seat.status !== 'AVAILABLE' && (
                      <span className="text-[9px] font-normal leading-none -mt-0.5">
                        {seat.gender === 'MALE' ? 'Bay' : 'Bayan'}
                      </span>
                    )}
                  </button>
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="mt-6 flex flex-wrap gap-4 justify-center text-xs font-semibold text-gray-600 bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded-md border border-gray-300 bg-white"></div>
          <span>Boş</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded-md border border-blue-300 bg-blue-100"></div>
          <span>Bay Dolu</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded-md border border-pink-300 bg-pink-100"></div>
          <span>Bayan Dolu</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded-md bg-indigo-600"></div>
          <span>Seçili</span>
        </div>
      </div>
    </div>
  );
};
