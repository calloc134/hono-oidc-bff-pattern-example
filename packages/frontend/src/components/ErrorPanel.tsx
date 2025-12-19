interface ErrorPanelProps {
  errorMessage: string;
  onRetry: () => void;
  onReload: () => void;
}

export function ErrorPanel({
  errorMessage,
  onRetry,
  onReload,
}: ErrorPanelProps) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-900">
        <p className="text-sm font-medium">エラー</p>
        <p className="mt-1 wrap-break-word text-sm">{errorMessage}</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
        >
          再試行
        </button>
        <button
          type="button"
          onClick={onReload}
          className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-900 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
        >
          ページ再読み込み
        </button>
      </div>
    </div>
  );
}
