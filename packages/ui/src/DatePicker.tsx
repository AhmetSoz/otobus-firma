import * as React from 'react';

export interface DatePickerProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  error?: string;
}

export const DatePicker = React.forwardRef<HTMLInputElement, DatePickerProps>(
  ({ className = '', label, error, ...props }, ref) => {
    // Force min date to today's date in Europe/Istanbul timezone (or UTC)
    const today = React.useMemo(() => {
      const d = new Date();
      // Format as YYYY-MM-DD in local/TR time
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    }, []);

    // Set max date to today + 90 days (standard intercity booking window)
    const maxDate = React.useMemo(() => {
      const d = new Date();
      d.setDate(d.getDate() + 90);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    }, []);

    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label className="text-sm font-semibold text-slate-700 tracking-wide">
            {label}
          </label>
        )}
        <div className="relative">
          <input
            ref={ref}
            type="date"
            min={today}
            max={maxDate}
            className={`w-full px-4 py-2.5 rounded-xl border bg-white text-slate-800 text-sm shadow-sm transition-all duration-200 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 pr-10 ${
              error ? 'border-red-400 focus:border-red-500 focus:ring-red-100' : 'border-slate-300'
            } ${className}`}
            {...props}
          />
          <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
          </div>
        </div>
        {error && <span className="text-xs text-red-500 font-medium pl-1">{error}</span>}
      </div>
    );
  }
);

DatePicker.displayName = 'DatePicker';
