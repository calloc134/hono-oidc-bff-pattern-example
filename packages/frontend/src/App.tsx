import { useQuery, useQueryClient } from "@tanstack/react-query";
import { me, login, logout, type User } from "./api";

function App() {
  const queryClient = useQueryClient();

  const meQuery = useQuery({
    queryKey: ["me"],
    queryFn: me,
    // 失敗時リトライはデフォルトで行われるため、認証系エンドポイントでは止めたい場合が多い
    retry: false,
    staleTime: 60 * 1000,
  });

  const user: User | null = meQuery.data?.user ?? null;
  const errorMessage =
    meQuery.error instanceof Error
      ? meQuery.error.message
      : "エラーが発生しました";

  const handleLogout = async () => {
    await logout();
    // logout がリダイレクトしない実装でも、UIを即座に未ログイン状態にできる
    queryClient.removeQueries({ queryKey: ["me"], exact: true });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-200 text-slate-900">
      <div className="mx-auto flex min-h-screen max-w-4xl items-center justify-center p-6">
        <div className="w-full max-w-xl rounded-2xl bg-white/90 p-6 shadow-xl ring-1 ring-slate-200 backdrop-blur sm:p-8">
          <header className="mb-6 flex items-start justify-between gap-4">
            <div>
              <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
                Auth0 BFF Pattern Example
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Tailwind CSS + TanStack Query（React Query）
              </p>
            </div>

            <span
              className={[
                "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset",
                user
                  ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                  : "bg-slate-50 text-slate-700 ring-slate-200",
              ].join(" ")}
            >
              {user ? "ログイン中" : "未ログイン"}
            </span>
          </header>

          {meQuery.isPending && (
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-slate-900" />
              <p className="text-sm text-slate-700">読み込み中...</p>
            </div>
          )}

          {meQuery.isError && (
            <div className="space-y-4">
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-900">
                <p className="text-sm font-medium">エラー</p>
                <p className="mt-1 break-words text-sm">{errorMessage}</p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => meQuery.refetch()}
                  className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                >
                  再試行
                </button>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-900 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                >
                  ページ再読み込み
                </button>
              </div>
            </div>
          )}

          {meQuery.isSuccess && (
            <>
              {user ? (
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
                      <dt className="text-xs font-medium text-slate-500">
                        名前
                      </dt>
                      <dd className="sm:col-span-2">{user.name ?? "未設定"}</dd>
                    </div>
                    <div className="grid grid-cols-1 gap-1 p-4 sm:grid-cols-3 sm:items-center">
                      <dt className="text-xs font-medium text-slate-500">
                        メール
                      </dt>
                      <dd className="sm:col-span-2">
                        {user.email ?? "未設定"}
                      </dd>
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
                      onClick={handleLogout}
                      className="inline-flex items-center justify-center rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white shadow hover:bg-rose-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
                    >
                      ログアウト
                    </button>
                    <button
                      type="button"
                      onClick={() => meQuery.refetch()}
                      className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-900 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                    >
                      更新
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <h2 className="text-base font-semibold">未ログイン</h2>
                    <p className="mt-1 text-sm text-slate-600">
                      ログインしてユーザー情報を表示します。
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => login()}
                    className="inline-flex w-full items-center justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                  >
                    ログイン
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
