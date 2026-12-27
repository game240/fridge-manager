import { cn } from '../../../utils/cn';

export function ItemScopeBadge({ isShared }: { isShared: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded-md border px-2 py-0.5 text-[11px] font-bold leading-4',
        isShared
          ? 'border-[#b9d9c8] bg-[#eef8f1] text-[#1f674d]'
          : 'border-[#d3dcd6] bg-[#f7faf8] text-[#52635b]',
      )}
    >
      {isShared ? '공용' : '개인'}
    </span>
  );
}
