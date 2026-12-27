import { Switch } from '../../atoms/Switch';

export function SharedItemSwitch({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <div className="flex w-full items-center justify-between rounded-xl border border-[#dce5e0] bg-white p-[13px] text-[13px] font-medium text-[#586a61]">
      <span>함께 먹을 수 있어요</span>
      <Switch checked={checked} onCheckedChange={onChange} aria-label="공용 품목 설정" />
    </div>
  );
}
