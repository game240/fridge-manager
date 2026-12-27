import * as React from 'react';
import { cn } from '../../utils/cn';

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'icon';
};

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'default', type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c9b7b] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
        variant === 'default' && 'bg-[#173e35] text-white shadow-sm hover:bg-[#245448]',
        variant === 'outline' &&
          'border border-[#dce5e0] bg-white text-[#36564b] hover:border-[#b9d0c5] hover:bg-[#f7faf8]',
        variant === 'ghost' && 'bg-transparent text-[#687a72] hover:bg-[#eef4f0]',
        size === 'default' && 'min-h-11 px-4 py-3',
        size === 'icon' && 'h-10 w-10',
        className,
      )}
      {...props}
    />
  ),
);

Button.displayName = 'Button';

export { Button };
