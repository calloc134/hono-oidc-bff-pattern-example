export function LoadingPanel() {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
      <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-slate-900" />
      <p className="text-sm text-slate-700">読み込み中...</p>
    </div>
  );
}
