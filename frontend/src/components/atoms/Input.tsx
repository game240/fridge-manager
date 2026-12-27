import * as React from 'react';
import { cn } from '../../utils/cn';

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={cn(
        'flex h-12 w-full rounded-xl border border-[#dce5e0] bg-white px-3.5 text-sm text-[#17212b] shadow-sm outline-none transition-colors placeholder:text-[#a3b0aa] focus:border-[#4c9b7b] focus:ring-2 focus:ring-[#4c9b7b]/15 disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  ),
);

Input.displayName = 'Input';

export { Input };
