import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../utils/cn';

type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement>;

const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, children, ...props }, ref) => (
    <div className="relative">
      <select
        ref={ref}
        className={cn(
          'h-12 w-full appearance-none rounded-xl border border-[#dce5e0] bg-white px-3.5 pr-10 text-sm text-[#17212b] shadow-sm outline-none transition-colors focus:border-[#4c9b7b] focus:ring-2 focus:ring-[#4c9b7b]/15',
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#759086]"
      />
    </div>
  ),
);

Select.displayName = 'Select';

export { Select };
