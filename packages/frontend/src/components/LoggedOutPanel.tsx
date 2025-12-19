interface LoggedOutPanelProps {
  onLogin: () => void;
}

export function LoggedOutPanel({ onLogin }: LoggedOutPanelProps) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold">未ログイン</h2>
        <p className="mt-1 text-sm text-slate-600">
          ログインしてユーザー情報を表示します。
        </p>
      </div>

      <button
        type="button"
        onClick={onLogin}
        className="inline-flex w-full items-center justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
      >
        ログイン
      </button>
    </div>
  );
}
