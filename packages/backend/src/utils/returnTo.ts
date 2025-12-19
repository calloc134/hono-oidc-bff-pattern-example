const DEFAULT_RETURN_TO_PATH = "/";
const MAX_RETURN_TO_LEN = 2048; // 任意（Location ヘッダ肥大化対策）

// 制御文字の%エンコード（%00-%1F, %7F）検出
const ENCODED_CTL_RE = /%(?:0[0-9a-f]|1[0-9a-f]|7f)/i;
// いわゆる CR/LF だけ明示したいならこちらでも可: /%(?:0d|0a)/i

function decodeURIComponentSafe(x: string): string | null {
  try {
    return decodeURIComponent(x);
  } catch {
    return null;
  }
}

function hasUnsafeSequences(raw: string): boolean {
  // 生の制御文字（CR/LF等）
  if (/[\u0000-\u001F\u007F]/.test(raw)) return true;

  // 文字列としての %0d%0a 等（URLエンコードされた制御文字）拒否
  if (ENCODED_CTL_RE.test(raw)) return true;

  // バックスラッシュ拒否（\\ や %5c 系）
  if (raw.includes("\\") || /%5c/i.test(raw)) return true;

  // 追加の防御: 1〜2回デコードされる経路を想定して、段階的に検査
  let t = raw;
  for (let i = 0; i < 2; i++) {
    const dec = decodeURIComponentSafe(t);
    if (dec == null || dec === t) break;
    t = dec;

    if (/[\u0000-\u001F\u007F]/.test(t)) return true;
    if (ENCODED_CTL_RE.test(t)) return true;
    if (t.includes("\\") || /%5c/i.test(t)) return true;

    // 絶対URL/スキーム/スキーム相対を"デコード後"も含めて拒否
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(t)) return true; // http:, https:, javascript: 等
    if (t.startsWith("//")) return true;
  }

  return false;
}

export function normalizeReturnToPath(
  raw: string | null,
  frontOrigin: string
): string {
  let front: URL;
  try {
    front = new URL(frontOrigin);
  } catch {
    throw new Error("Invalid FRONT_ORIGIN");
  }

  const fallback = DEFAULT_RETURN_TO_PATH;
  if (raw == null) return fallback;

  const s = raw.trim();
  if (s === "" || s.length > MAX_RETURN_TO_LEN) return fallback;

  // (1) %0d%0a（URLエンコードされたCR/LF）含む制御文字シーケンス拒否
  //     + 追加でデコード経路も想定して段階チェック
  if (hasUnsafeSequences(s)) return fallback;

  // (2) 絶対URLを許容しない（パスのみ許可）
  //     「/」で始まり、かつ「//」(スキーム相対) は拒否
  if (!s.startsWith("/") || s.startsWith("//")) return fallback;

  // dot-segment 正規化（/a/../b など）も含めて正規化
  const u = new URL(s, front.origin);
  return `${u.pathname}${u.search}${u.hash}`;
}
