import { useQuery, useQueryClient } from "@tanstack/react-query";
import { me, type User } from "./api/me";
import { login, logout } from "./api/auth";
import { LoadingPanel } from "./components/LoadingPanel";
import { ErrorPanel } from "./components/ErrorPanel";
import { LoggedInPanel } from "./components/LoggedInPanel";
import { LoggedOutPanel } from "./components/LoggedOutPanel";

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
    await queryClient.invalidateQueries({ queryKey: ["me"], exact: true });
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-50 to-slate-200 text-slate-900">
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

          {meQuery.isPending && <LoadingPanel />}

          {meQuery.isError && (
            <ErrorPanel
              errorMessage={errorMessage}
              onRetry={() => meQuery.refetch()}
              onReload={() => window.location.reload()}
            />
          )}

          {meQuery.isSuccess && (
            <>
              {user ? (
                <LoggedInPanel
                  user={user}
                  onLogout={handleLogout}
                  onRefresh={() => meQuery.refetch()}
                />
              ) : (
                <LoggedOutPanel onLogin={() => login()} />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
