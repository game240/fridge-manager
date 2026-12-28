import { useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { ko } from 'react-day-picker/locale';
import { cn } from '../../../utils/cn';
import { Calendar } from '../../atoms/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '../../atoms/popover';
import { formatDate } from './itemDisplay';

function parseDate(value: string) {
  if (!value) return undefined;
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return undefined;
  return new Date(year, month - 1, day);
}

function formatInputDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function DateField({
  id,
  value,
  onChange,
  label,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const selectedDate = parseDate(value);
  const currentYear = new Date().getFullYear();
  const selectedYear = selectedDate?.getFullYear() ?? currentYear;
  const startMonth = new Date(Math.min(currentYear - 1, selectedYear), 0, 1);
  const endMonth = new Date(Math.max(currentYear + 10, selectedYear), 11, 1);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          className={cn(
            'flex h-12 w-full items-center justify-between rounded-xl border border-[#dce5e0] bg-white px-3.5 text-left text-sm font-medium text-[#17212b] shadow-sm transition-colors hover:border-[#b9d0c5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c9b7b] focus-visible:ring-offset-2',
            !value && 'text-[#a3b0aa]',
          )}
          aria-label={label}
          aria-haspopup="dialog"
        >
          <span>{value ? formatDate(`${value}T00:00:00+09:00`) : '날짜를 선택하세요'}</span>
          <CalendarDays className="h-4 w-4 text-[#586a61]" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto">
        <Calendar
          mode="single"
          captionLayout="dropdown"
          locale={ko}
          startMonth={startMonth}
          endMonth={endMonth}
          formatters={{ formatYearDropdown: (year) => `${year.getFullYear()}년` }}
          selected={selectedDate}
          onSelect={(date) => {
            if (!date) return;
            onChange(formatInputDate(date));
            setOpen(false);
          }}
          autoFocus
        />
      </PopoverContent>
    </Popover>
  );
}
