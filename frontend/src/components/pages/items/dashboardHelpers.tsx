import type { ConsumptionRequest } from '../../../api';

export function RequestErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="grid justify-items-center gap-3 px-5 py-12 text-center" role="alert">
      <p className="m-0 text-[13px] text-[#c44545]">{message}</p>
      <button
        className="rounded-lg border border-[#dce5e0] bg-white px-3.5 py-2 text-[12px] font-bold text-[#36564b] transition-colors hover:bg-[#f7faf8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c9b7b] focus-visible:ring-offset-2"
        onClick={onRetry}
      >
        다시 시도
      </button>
    </div>
  );
}

export function latestRequestPerRequester(requests: ConsumptionRequest[]) {
  const latest = new Map<string, ConsumptionRequest>();
  for (const request of requests) {
    const key = `${request.item.id}:${request.requester.id}`;
    const previous = latest.get(key);
    if (
      !previous ||
      request.createdAt > previous.createdAt ||
      (request.createdAt === previous.createdAt && request.id > previous.id)
    ) {
      latest.set(key, request);
    }
  }
  return [...latest.values()];
}
