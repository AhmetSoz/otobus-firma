import * as React from 'react';

export interface CountdownTimerProps {
  seconds: number;
  onExpire?: () => void;
  className?: string;
}

export const CountdownTimer: React.FC<CountdownTimerProps> = ({
  seconds,
  onExpire,
  className = '',
}) => {
  const [timeLeft, setTimeLeft] = React.useState(seconds);

  React.useEffect(() => {
    setTimeLeft(seconds);
  }, [seconds]);

  React.useEffect(() => {
    if (timeLeft <= 0) {
      if (onExpire) onExpire();
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, onExpire]);

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(remainingSecs).padStart(2, '0')}`;
  };

  const isCritical = timeLeft < 60;

  return (
    <div
      className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-bold transition-all duration-300 ${
        isCritical
          ? 'bg-orange-50 border-orange-200 text-orange-700 animate-pulse shadow-sm shadow-orange-100'
          : 'bg-indigo-50 border-indigo-100 text-brand-600'
      } ${className}`}
    >
      <svg
        className={`w-4 h-4 ${isCritical ? 'text-orange-600' : 'text-brand-500'}`}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2.5}
          d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
      <span>
        {timeLeft > 0 ? `${formatTime(timeLeft)} kaldı` : 'Süre doldu'}
      </span>
    </div>
  );
};
