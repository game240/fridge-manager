import { useCallback, useEffect, useRef, useState } from 'react';
import { api, session } from '@/api';
import { binding, disconnect, proof } from '@/push';
import type { Session } from '@/session';

type PushAction = 'on' | 'off' | 'test';
export const TEST_DELAY_SECONDS = 5;

function unsupported() {
  if (!window.isSecureContext) return 'HTTPS로 접속하면 알림을 받을 수 있어요.';
  if (
    (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) &&
    !matchMedia('(display-mode: standalone)').matches &&
    !('standalone' in navigator && navigator.standalone)
  ) {
    return '공유 메뉴에서 홈 화면에 추가한 뒤 앱을 열어 주세요.';
  }
  if (!(
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window &&
    'indexedDB' in window
  ))
    return '이 브라우저는 푸시 알림을 지원하지 않아요.';
  return '';
}

export function usePushSettings(current: Session) {
  const [on, setOn] = useState(false);
  const [checking, setChecking] = useState(true);
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [retryOff, setRetryOff] = useState(false);
  const [scheduled, setScheduled] = useState(false);
  const [pending, setPending] = useState<PushAction | null>(null);
  const lock = useRef(false);
  const generation = useRef(0);
  const key = useRef('');
  const inspect = useCallback(async () => {
    const check = ++generation.current;
    setChecking(true);
    const issue = unsupported();
    try {
      if (issue) {
        setReason(issue);
        return;
      }
      const permission = Notification.permission;
      setPermission(permission);
      const [config, reg, local] = await Promise.all([
        api.pushConfig(),
        navigator.serviceWorker.getRegistration(),
        binding(),
      ]);
      const sub = await reg?.pushManager.getSubscription();
      const remote =
        sub && local?.userId === current.userId
          ? await api.pushStatus(proof(current.userId, sub))
          : null;
      if (check !== generation.current) return;
      const connected = Boolean(
        remote?.connection && remote.connection === local?.connection && permission === 'granted',
      );
      setOn(connected);
      key.current = config.publicKey ?? '';
      if (permission === 'denied')
        setReason('브라우저나 기기 설정에서 알림을 허용한 뒤 다시 열어 주세요.');
      else if (!key.current) setReason('서버에서 푸시 알림을 사용 설정한 후 다시 시도해 주세요.');
      else if (!reg?.active) setReason('앱을 새로고침한 후 다시 확인해 주세요.');
      else setReason('');
    } catch {
      if (check === generation.current)
        setReason('연결 상태를 확인하지 못했어요. 다시 확인해 주세요.');
    } finally {
      if (check === generation.current) setChecking(false);
    }
  }, [current.userId]);

  useEffect(() => {
    const refresh = () => {
      if (!lock.current) void inspect();
    };
    refresh();
    window.addEventListener('focus', refresh);
    return () => {
      generation.current++;
      window.removeEventListener('focus', refresh);
    };
  }, [inspect]);

  useEffect(() => {
    if (!scheduled) return;
    const timer = window.setTimeout(() => setScheduled(false), TEST_DELAY_SECONDS * 1000);
    return () => window.clearTimeout(timer);
  }, [scheduled]);

  async function perform(action: PushAction) {
    if (lock.current) return;
    lock.current = true;
    setPending(action);
    setError('');
    try {
      if (action === 'off') {
        setScheduled(false);
        await disconnect(current);
        setOn(false);
        setRetryOff(false);
      } else if (action === 'test') {
        const sub = await (
          await navigator.serviceWorker.getRegistration()
        )?.pushManager.getSubscription();
        if (!sub) throw new Error('구독을 다시 확인해 주세요.');
        await api.pushTest(proof(current.userId, sub));
        setScheduled(true);
      } else {
        if (Notification.permission !== 'granted') {
          const result = await Notification.requestPermission();
          if (result === 'default') setError('알림을 받으려면 권한을 허용해 주세요.');
          if (result !== 'granted') return;
        }
        const reg = await navigator.serviceWorker.getRegistration();
        if (!reg?.active) throw new Error('앱을 새로고침해 주세요.');
        const previous = await reg.pushManager.getSubscription();
        if (previous) await previous.unsubscribe();
        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: key.current,
        });
        try {
          const { connection } = await api.pushRegister({
            ...proof(current.userId, sub),
            p256dh: sub.toJSON().keys!.p256dh,
          });
          if (session.get()?.userId !== current.userId) throw new Error('다시 입장해 주세요.');
          await binding({ userId: current.userId, connection });
        } catch (e) {
          await sub.unsubscribe();
          throw e;
        }
      }
    } catch (e) {
      if (action === 'off') setRetryOff(true);
      setError(
        e instanceof Error && !(e instanceof DOMException)
          ? e.message
          : '처리하지 못했어요. 다시 시도해 주세요.',
      );
    } finally {
      await inspect();
      lock.current = false;
      setPending(null);
    }
  }
  return {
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
  };
}
