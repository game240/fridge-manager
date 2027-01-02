import { ArrowLeft, Bell, Send } from 'lucide-react';
import { Switch } from '@/components/atoms/Switch';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/atoms/Tooltip';
import type { Session } from '@/session';
import { TEST_DELAY_SECONDS, usePushSettings } from './usePushSettings';

export function SettingsPage({ current, onBack }: { current: Session; onBack: () => void }) {
  const {
    on,
    checking,
    permission,
    reason,
    error,
    retryOff,
    scheduled,
    pending,
    perform,
    inspect,
  } = usePushSettings(current);
  const busy = pending !== null;
  const checked = pending === 'on' || (pending !== 'off' && on);
  function subscriptionStatus() {
    if (pending === 'on') return '연결 중';
    if (pending === 'off') return '해제 중';
    if (checking) return '확인 중';
    if (retryOff) return '해제 실패';
    if (on) return '연결됨';
    return reason ? '확인 필요' : '꺼짐';
  }
  const permissionText = { default: '미허용', granted: '허용됨', denied: '차단됨' }[permission];
  return (
    <main className="mx-auto max-w-140 px-5 py-4 text-ink">
      <header className="flex items-center gap-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label="뒤로 가기"
              onClick={onBack}
              disabled={busy}
              className="-ml-2 grid size-11 place-items-center rounded-full hover:bg-emerald-950/5"
            >
              <ArrowLeft size={22} />
            </button>
          </TooltipTrigger>
          <TooltipContent>뒤로 가기</TooltipContent>
        </Tooltip>
        <h1 className="text-xl font-bold">설정</h1>
      </header>
      <section className="mt-7" aria-labelledby="push-heading">
        <h2 className="mb-3 flex items-center gap-2 text-base font-bold" id="push-heading">
          <Bell size={18} />
          푸시 알림
        </h2>
        <div className="rounded-2xl border border-outline bg-white px-5 pb-5 pt-3">
          <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 font-bold">
            이 기기에서 알림 받기
            <Switch
              aria-label="이 기기에서 알림 받기"
              className="shrink-0"
              checked={checked}
              disabled={busy || checking || retryOff || (!on && !!reason)}
              onCheckedChange={(value) => void perform(value ? 'on' : 'off')}
            />
          </label>
          <dl className="mt-3 grid gap-3 border-t border-outline pt-4 text-sm">
            <div className="flex justify-between">
              <dt>알림 권한</dt>
              <dd>{checking && !busy ? '확인 중' : permissionText}</dd>
            </div>
            <div className="flex justify-between">
              <dt>푸시 구독</dt>
              <dd className="font-bold" aria-live="polite">
                {subscriptionStatus()}
              </dd>
            </div>
          </dl>
          {reason && (
            <div className="mt-4 rounded-xl bg-surface px-4 pt-3 text-sm" role="status">
              {reason}
              <button
                className="block min-h-11 font-bold underline underline-offset-4"
                disabled={checking || busy}
                onClick={() => void inspect()}
              >
                다시 확인
              </button>
            </div>
          )}
        </div>
        <button
          onClick={() => void perform('test')}
          disabled={!on || !!reason || retryOff || busy || checking || scheduled}
          className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-ink px-4 text-sm font-bold text-white disabled:bg-inactive disabled:text-secondary-ink"
        >
          <Send size={16} />
          {scheduled ? '테스트 알림 예약됨' : '테스트 알림 보내기'}
        </button>
        <p
          className="mt-3 text-center break-keep text-sm leading-relaxed text-secondary-ink"
          role="status"
        >
          {scheduled
            ? `${TEST_DELAY_SECONDS}초 뒤에 테스트 알림을 보낼게요.`
            : `버튼을 누르면 ${TEST_DELAY_SECONDS}초 뒤 알림을 보내요.`}
        </p>
        {error && (
          <p className="mt-3 text-center text-sm text-red-800" role="alert">
            {error}
          </p>
        )}
        {retryOff && (
          <button
            disabled={busy}
            onClick={() => void perform('off')}
            className="min-h-11 w-full text-sm font-bold underline"
          >
            해제 다시 시도
          </button>
        )}
      </section>
    </main>
  );
}
