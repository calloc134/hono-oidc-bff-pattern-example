import type { User } from "../api/me";

interface LoggedInPanelProps {
  user: User;
  onLogout: () => void;
  onRefresh: () => void;
}

export function LoggedInPanel({
  user,
  onLogout,
  onRefresh,
}: LoggedInPanelProps) {
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4">
        {user.picture ? (
          <img
            src={user.picture}
            alt="User avatar"
            width={64}
            height={64}
            className="h-16 w-16 rounded-full ring-1 ring-slate-200"
          />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600 ring-1 ring-slate-200">
            N/A
          </div>
        )}

        <div className="min-w-0">
          <p className="truncate text-base font-semibold">
            {user.name ?? "未設定"}
          </p>
          <p className="truncate text-sm text-slate-600">
            {user.email ?? "未設定"}
          </p>
        </div>
      </div>

      <dl className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
        <div className="grid grid-cols-1 gap-1 p-4 sm:grid-cols-3 sm:items-center">
          <dt className="text-xs font-medium text-slate-500">名前</dt>
          <dd className="sm:col-span-2">{user.name ?? "未設定"}</dd>
        </div>
        <div className="grid grid-cols-1 gap-1 p-4 sm:grid-cols-3 sm:items-center">
          <dt className="text-xs font-medium text-slate-500">メール</dt>
          <dd className="sm:col-span-2">{user.email ?? "未設定"}</dd>
        </div>
        <div className="grid grid-cols-1 gap-1 p-4 sm:grid-cols-3 sm:items-center">
          <dt className="text-xs font-medium text-slate-500">ID</dt>
          <dd className="break-all font-mono text-sm sm:col-span-2">
            {user.sub}
          </dd>
        </div>
      </dl>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center justify-center rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white shadow hover:bg-rose-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
        >
          ログアウト
        </button>
        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-900 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
        >
          更新
        </button>
      </div>
    </div>
  );
}
