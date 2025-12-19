import { useEffect, useState } from "react";
import { me, login, logout, type User } from "./api";
import "./App.css";

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const result = await me();
        setUser(result?.user ?? null);
      } catch (e) {
        setError(e instanceof Error ? e.message : "エラーが発生しました");
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, []);

  if (loading) {
    return (
      <div className="container">
        <p>読み込み中...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container">
        <p className="error">エラー: {error}</p>
        <button onClick={() => window.location.reload()}>再読み込み</button>
      </div>
    );
  }

  return (
    <div className="container">
      <h1>Auth0 BFF Pattern Example</h1>

      {user ? (
        <div className="user-info">
          <h2>ログイン中</h2>
          {user.picture && (
            <img
              src={user.picture}
              alt="User avatar"
              className="avatar"
              width={80}
              height={80}
            />
          )}
          <p>
            <strong>名前:</strong> {user.name ?? "未設定"}
          </p>
          <p>
            <strong>メール:</strong> {user.email ?? "未設定"}
          </p>
          <p>
            <strong>ID:</strong> {user.sub}
          </p>
          <button onClick={() => logout()} className="logout-btn">
            ログアウト
          </button>
        </div>
      ) : (
        <div className="login-prompt">
          <h2>未ログイン</h2>
          <p>ログインしてユーザー情報を表示します。</p>
          <button onClick={() => login()} className="login-btn">
            ログイン
          </button>
        </div>
      )}
    </div>
  );
}

export default App;
