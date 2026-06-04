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
      let cIdx = seat.col - 1;

      if (layoutType === 'L2P1') {
        // Map database columns (1, 2, 3) to grid columns:
        // col=3 -> cIdx=0 (single seat on the left)
        // col=1 -> cIdx=2 (left seat of the double pair)
        // col=2 -> cIdx=3 (right seat of the double pair)
        // cIdx=1 is left as null (the aisle in the middle)
        if (seat.col === 3) {
          cIdx = 0;
        } else if (seat.col === 1) {
          cIdx = 2;
        } else if (seat.col === 2) {
          cIdx = 3;
        }
      } else if (layoutType === 'L2P2') {
        // Map database columns (1, 2, 3, 4) to grid columns:
        // col=1 -> cIdx=0
        // col=2 -> cIdx=1
        // col=3 -> cIdx=3
        // col=4 -> cIdx=4
        // cIdx=2 is left as null (the aisle in the middle)
        if (seat.col === 1) {
          cIdx = 0;
        } else if (seat.col === 2) {
          cIdx = 1;
        } else if (seat.col === 3) {
          cIdx = 3;
        } else if (seat.col === 4) {
          cIdx = 4;
        }
      }

      if (rIdx >= 0 && rIdx < maxRow && cIdx >= 0 && cIdx < colsCount) {
        grid[rIdx]![cIdx] = seat;
      }
    });

    return grid;
  }, [seats, maxRow, colsCount, layoutType]);

  const getSeatColor = (seat: Seat) => {
    const isSelected = selectedSeats.includes(seat.seatNo);
    if (isSelected) {
      return 'bg-brand-600 border-brand-700 text-white hover:bg-brand-700 shadow-md transform -translate-y-0.5 scale-105';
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
        return 'bg-white border-gray-300 text-gray-700 hover:border-brand-500 hover:bg-brand-50 hover:shadow';
    }
  };

  return (
    <div className={`flex flex-col items-center p-6 bg-gray-50 rounded-2xl border border-gray-100 shadow-sm ${className}`}>
      {/* Bus Body */}
      <div className="relative w-full max-w-sm bg-white rounded-3xl border-4 border-gray-300 shadow-lg p-4 pt-16 pb-8 overflow-hidden">
        {/* Front Glass / Cockpit */}
        <div className="absolute top-0 left-0 right-0 h-10 bg-gradient-to-b from-gray-700 to-gray-800 flex items-center justify-between px-6 border-b-2 border-gray-900">
          {/* Left Light & Steering Wheel for Driver on the Left */}
          <div className="flex items-center gap-2">
            <div className="w-3.5 h-1.5 bg-yellow-300 rounded-full animate-pulse"></div>
            <div className="text-gray-400" title="Şoför Koltuğu">
              <svg
                className="w-5 h-5 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <circle cx="12" cy="12" r="9" strokeWidth={2} />
                <circle cx="12" cy="12" r="2.5" strokeWidth={2} />
                <path strokeLinecap="round" strokeWidth={2} d="M12 12V3M12 12l-7.79 4.5M12 12l7.79 4.5" />
              </svg>
            </div>
          </div>
          <span className="text-[10px] text-gray-500 font-bold tracking-widest">KOKPİT</span>
          {/* Right Light */}
          <div className="w-3.5 h-1.5 bg-yellow-300 rounded-full animate-pulse"></div>
        </div>

        {/* Doors on the right side */}
        {/* Front Door */}
        <div 
          className="absolute right-0 top-[60px] w-2.5 h-12 bg-gray-200 border-l border-y border-gray-400 rounded-l shadow-inner z-20 flex flex-col justify-between py-1 px-[1.5px]"
          title="Ön Kapı"
        >
          <div className="w-full h-3.5 bg-sky-100/80 rounded-sm border border-sky-300" />
          <div className="w-full h-3.5 bg-sky-100/80 rounded-sm border border-sky-300" />
        </div>
        
        {/* Middle Door */}
        <div 
          className="absolute right-0 top-1/2 -translate-y-1/2 w-2.5 h-12 bg-gray-200 border-l border-y border-gray-400 rounded-l shadow-inner z-20 flex flex-col justify-between py-1 px-[1.5px]"
          title="Orta Kapı"
        >
          <div className="w-full h-3.5 bg-sky-100/80 rounded-sm border border-sky-300" />
          <div className="w-full h-3.5 bg-sky-100/80 rounded-sm border border-sky-300" />
        </div>
        
        {/* Rear Door */}
        <div 
          className="absolute right-0 bottom-[40px] w-2.5 h-12 bg-gray-200 border-l border-y border-gray-400 rounded-l shadow-inner z-20 flex flex-col justify-between py-1 px-[1.5px]"
          title="Arka Kapı"
        >
          <div className="w-full h-3.5 bg-sky-100/80 rounded-sm border border-sky-300" />
          <div className="w-full h-3.5 bg-sky-100/80 rounded-sm border border-sky-300" />
        </div>

        {/* Dashboard Indicator */}
        <div className="w-full flex items-center justify-between text-xs text-gray-400 font-medium px-2 mb-4 border-b border-gray-100 pb-2">
          <span>ŞOFÖR</span>
          <span>ÖN / FRONT</span>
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
                    className={`h-10 rounded-xl border flex flex-col items-center justify-center font-bold text-xs transition-all duration-200 outline-none focus:ring-2 focus:ring-offset-1 focus:ring-brand-500 ${getSeatColor(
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
          <div className="w-4 h-4 rounded-md bg-brand-600"></div>
          <span>Seçili</span>
        </div>
      </div>
    </div>
  );
};
