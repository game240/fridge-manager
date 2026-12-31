'use client';

import * as React from 'react';
import { cn } from '../../utils/cn';
import { DayPicker, getDefaultClassNames, type DayButton, type Locale } from 'react-day-picker';

import { Button } from '@/components/atoms/Button';
import { ChevronLeftIcon, ChevronRightIcon, ChevronDownIcon } from 'lucide-react';

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  captionLayout = 'label',
  buttonVariant = 'ghost',
  locale,
  formatters,
  components,
  ...props
}: React.ComponentProps<typeof DayPicker> & {
  buttonVariant?: React.ComponentProps<typeof Button>['variant'];
}) {
  const defaultClassNames = getDefaultClassNames();
  const navigationButtonClassName =
    buttonVariant === 'outline'
      ? 'border border-[#dce5e0] bg-white text-[#36564b] hover:border-[#b9d0c5] hover:bg-[#f7faf8]'
      : buttonVariant === 'default'
        ? 'bg-[#173e35] text-white hover:bg-[#245448]'
        : 'bg-transparent text-[#687a72] hover:bg-[#eef4f0]';

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn(
        'group/calendar bg-white p-2 [--cell-radius:var(--radius-md)] [--cell-size:--spacing(7)] in-data-[slot=card-content]:bg-transparent in-data-[slot=popover-content]:bg-transparent dark:bg-[#173e35]',
        String.raw`rtl:**:[.rdp-button\_next>svg]:rotate-180`,
        String.raw`rtl:**:[.rdp-button\_previous>svg]:rotate-180`,
        className,
      )}
      captionLayout={captionLayout}
      locale={locale}
      formatters={{
        formatMonthDropdown: (date) => date.toLocaleString(locale?.code, { month: 'short' }),
        ...formatters,
      }}
      classNames={{
        root: cn('w-fit', defaultClassNames.root),
        months: cn('relative flex flex-col gap-4 md:flex-row', defaultClassNames.months),
        month: cn('flex w-full flex-col gap-4', defaultClassNames.month),
        nav: cn(
          'absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1',
          defaultClassNames.nav,
        ),
        button_previous: cn(
          navigationButtonClassName,
          'size-(--cell-size) p-0 select-none aria-disabled:opacity-50',
          defaultClassNames.button_previous,
        ),
        button_next: cn(
          navigationButtonClassName,
          'size-(--cell-size) p-0 select-none aria-disabled:opacity-50',
          defaultClassNames.button_next,
        ),
        month_caption: cn(
          'flex h-(--cell-size) w-full items-center justify-center px-(--cell-size)',
          defaultClassNames.month_caption,
        ),
        dropdowns: cn(
          'flex h-(--cell-size) w-full items-center justify-center gap-1.5 text-sm font-medium',
          defaultClassNames.dropdowns,
        ),
        dropdown_root: cn(
          'relative inline-flex h-9 w-24 items-center rounded-lg border border-[#b9d0c5] bg-[#f7faf8] shadow-sm transition-colors hover:border-[#4c9b7b] data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-50',
          defaultClassNames.dropdown_root,
        ),
        dropdown: cn(
          'absolute inset-0 z-10 h-full w-full cursor-pointer appearance-none rounded-lg border-0 bg-transparent px-2.5 pr-7 text-sm font-bold text-[#173e35] opacity-100 outline-none focus:ring-2 focus:ring-[#4c9b7b]/20 dark:text-white',
          defaultClassNames.dropdown,
        ),
        months_dropdown: cn('min-w-20', defaultClassNames.months_dropdown),
        years_dropdown: cn('min-w-24', defaultClassNames.years_dropdown),
        caption_label: cn(
          'pointer-events-none z-0 flex w-full items-center justify-between whitespace-nowrap px-2.5 pr-2.5 font-bold text-[#173e35] select-none [&>svg]:size-3.5 [&>svg]:text-[#586a61] dark:text-white dark:[&>svg]:text-[#dce5e0]',
          captionLayout === 'label'
            ? 'text-sm'
            : 'flex items-center gap-1 rounded-(--cell-radius) text-sm [&>svg]:size-3.5 [&>svg]:text-oklch(0.556 0 0) dark:[&>svg]:text-oklch(0.708 0 0)',
          defaultClassNames.caption_label,
        ),
        month_grid: cn('w-full border-collapse', defaultClassNames.month_grid),
        weekdays: cn('flex', defaultClassNames.weekdays),
        weekday: cn(
          'flex-1 rounded-(--cell-radius) text-[0.8rem] font-normal text-[#8b9a93] select-none dark:text-[#dce5e0]',
          defaultClassNames.weekday,
        ),
        week: cn('mt-2 flex w-full', defaultClassNames.week),
        week_number_header: cn('w-(--cell-size) select-none', defaultClassNames.week_number_header),
        week_number: cn(
          'text-[0.8rem] text-[#8b9a93] select-none dark:text-[#dce5e0]',
          defaultClassNames.week_number,
        ),
        day: cn(
          'group/day relative aspect-square h-full w-full rounded-(--cell-radius) p-0 text-center select-none [&:last-child[data-selected=true]_button]:rounded-r-(--cell-radius)',
          props.showWeekNumber
            ? '[&:nth-child(2)[data-selected=true]_button]:rounded-l-(--cell-radius)'
            : '[&:first-child[data-selected=true]_button]:rounded-l-(--cell-radius)',
          defaultClassNames.day,
        ),
        range_start: cn(
          'relative isolate z-0 rounded-l-(--cell-radius) bg-oklch(0.97 0 0) after:absolute after:inset-y-0 after:right-0 after:w-4 after:bg-oklch(0.97 0 0) dark:bg-oklch(0.269 0 0) dark:after:bg-oklch(0.269 0 0)',
          defaultClassNames.range_start,
        ),
        range_middle: cn('rounded-none', defaultClassNames.range_middle),
        range_end: cn(
          'relative isolate z-0 rounded-r-(--cell-radius) bg-oklch(0.97 0 0) after:absolute after:inset-y-0 after:left-0 after:w-4 after:bg-oklch(0.97 0 0) dark:bg-oklch(0.269 0 0) dark:after:bg-oklch(0.269 0 0)',
          defaultClassNames.range_end,
        ),
        today: cn(
          'rounded-(--cell-radius) bg-[#f1f6f3] text-[#173e35] data-[selected=true]:rounded-none dark:bg-[#245448] dark:text-white',
          defaultClassNames.today,
        ),
        outside: cn(
          'text-[#a3b0aa] aria-selected:text-[#a3b0aa] dark:text-[#b9d0c5] dark:aria-selected:text-[#b9d0c5]',
          defaultClassNames.outside,
        ),
        disabled: cn('text-[#a3b0aa] opacity-50 dark:text-[#b9d0c5]', defaultClassNames.disabled),
        hidden: cn('invisible', defaultClassNames.hidden),
        ...classNames,
      }}
      components={{
        Root: ({ className, rootRef, ...props }) => {
          return <div data-slot="calendar" ref={rootRef} className={cn(className)} {...props} />;
        },
        Chevron: ({ className, orientation, ...props }) => {
          if (orientation === 'left') {
            return <ChevronLeftIcon className={cn('size-4', className)} {...props} />;
          }

          if (orientation === 'right') {
            return <ChevronRightIcon className={cn('size-4', className)} {...props} />;
          }

          return <ChevronDownIcon className={cn('size-4', className)} {...props} />;
        },
        DayButton: ({ ...props }) => <CalendarDayButton locale={locale} {...props} />,
        WeekNumber: ({ children, ...props }) => {
          return (
            <td {...props}>
              <div className="flex size-(--cell-size) items-center justify-center text-center">
                {children}
              </div>
            </td>
          );
        },
        ...components,
      }}
      {...props}
    />
  );
}

function CalendarDayButton({
  className,
  day,
  modifiers,
  locale,
  ...props
}: React.ComponentProps<typeof DayButton> & { locale?: Partial<Locale> }) {
  const defaultClassNames = getDefaultClassNames();

  const ref = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => {
    if (modifiers.focused) ref.current?.focus();
  }, [modifiers.focused]);

  return (
    <Button
      ref={ref}
      variant="ghost"
      size="icon"
      data-day={day.date.toLocaleDateString(locale?.code)}
      data-selected-single={
        modifiers.selected &&
        !modifiers.range_start &&
        !modifiers.range_end &&
        !modifiers.range_middle
      }
      data-range-start={modifiers.range_start}
      data-range-end={modifiers.range_end}
      data-range-middle={modifiers.range_middle}
      className={cn(
        'relative isolate z-10 flex aspect-square size-auto w-full min-w-(--cell-size) flex-col gap-1 border-0 leading-none font-normal text-[#36564b] group-data-[focused=true]/day:relative group-data-[focused=true]/day:z-10 group-data-[focused=true]/day:border-[#4c9b7b] group-data-[focused=true]/day:ring-[3px] group-data-[focused=true]/day:ring-[#4c9b7b]/50 data-[range-end=true]:rounded-(--cell-radius) data-[range-end=true]:rounded-r-(--cell-radius) data-[range-end=true]:bg-[#173e35] data-[range-end=true]:text-white data-[range-middle=true]:rounded-none data-[range-middle=true]:bg-[#f1f6f3] data-[range-middle=true]:text-[#173e35] data-[range-start=true]:rounded-(--cell-radius) data-[range-start=true]:rounded-l-(--cell-radius) data-[range-start=true]:bg-[#173e35] data-[range-start=true]:text-white data-[selected-single=true]:bg-[#173e35] data-[selected-single=true]:text-white dark:hover:text-white dark:group-data-[focused=true]/day:border-[#b9d0c5] dark:group-data-[focused=true]/day:ring-[#b9d0c5]/50 dark:data-[range-end=true]:bg-[#e8f1ed] dark:data-[range-end=true]:text-[#173e35] dark:data-[range-middle=true]:bg-[#245448] dark:data-[range-middle=true]:text-white dark:data-[range-start=true]:bg-[#e8f1ed] dark:data-[range-start=true]:text-[#173e35] dark:data-[selected-single=true]:bg-[#e8f1ed] dark:data-[selected-single=true]:text-[#173e35]',
        defaultClassNames.day,
        className,
      )}
      {...props}
    />
  );
}

export { Calendar, CalendarDayButton };
