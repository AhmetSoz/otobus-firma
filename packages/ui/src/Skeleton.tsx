'use client';

import * as React from 'react';

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
  variant?: 'text' | 'rect' | 'circle';
}

export function Skeleton({ className = '', variant = 'rect', ...props }: SkeletonProps) {
  const getVariantClass = () => {
    switch (variant) {
      case 'circle':
        return 'rounded-full';
      case 'text':
        return 'rounded h-3 w-3/4';
      case 'rect':
      default:
        return 'rounded-xl';
    }
  };

  return (
    <div
      className={`animate-pulse bg-slate-200/80 dark:bg-slate-700/80 ${getVariantClass()} ${className}`}
      {...props}
    />
  );
}
