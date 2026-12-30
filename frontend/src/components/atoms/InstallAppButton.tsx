import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { Button } from './Button';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

const PWA_TEST_PATH = '/pwa-test';

export function InstallAppButton() {
  const isPwaTestPath = window.location.pathname === PWA_TEST_PATH;
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!isPwaTestPath) return;

    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      ('standalone' in navigator && Boolean(navigator.standalone));
    setIsStandalone(standalone);
    setIsIOS(/iphone|ipad|ipod/i.test(navigator.userAgent));

    function handleBeforeInstallPrompt(event: Event) {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    }

    function handleAppInstalled() {
      setInstallPrompt(null);
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [isPwaTestPath]);

  if (!isPwaTestPath || isStandalone || dismissed) return null;

  async function install() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  }

  return (
    <div className="fixed inset-x-4 bottom-4 z-40 sm:left-auto sm:right-5 sm:w-[min(360px,calc(100vw-2rem))]">
      <section
        className="relative rounded-2xl border border-[#cfe2d7] bg-white p-4 pr-12 shadow-[0_10px_30px_rgba(23,62,53,0.16)]"
        aria-label="앱 설치 안내"
      >
        <button
          type="button"
          className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-lg text-[#687a72] transition-colors hover:bg-[#eef4f0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c9b7b] focus-visible:ring-offset-2"
          onClick={() => setDismissed(true)}
          aria-label="앱 설치 안내 닫기"
        >
          <X size={16} aria-hidden="true" />
        </button>
        <strong className="block text-[14px] font-extrabold text-[#173e35]">
          앱으로 사용해 보세요
        </strong>
        {installPrompt ? (
          <>
            <p className="m-0 mt-1 text-[12px] font-medium text-[#586a61]">
              홈 화면에 추가하면 더 빠르게 열 수 있어요.
            </p>
            <Button className="mt-3 min-h-9 px-3 py-2 text-[12px]" onClick={install}>
              <Download size={15} aria-hidden="true" />
              앱 설치
            </Button>
          </>
        ) : isIOS ? (
          <p className="m-0 mt-1 text-[12px] font-medium leading-5 text-[#586a61]">
            Safari의 공유 버튼을 누른 뒤 <strong>홈 화면에 추가</strong>를 선택하세요.
          </p>
        ) : (
          <p className="m-0 mt-1 text-[12px] font-medium leading-5 text-[#586a61]">
            브라우저 메뉴에서 <strong>홈 화면에 추가</strong> 또는 <strong>앱 설치</strong>를 선택하세요.
          </p>
        )}
      </section>
    </div>
  );
}
