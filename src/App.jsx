import { useEffect, useMemo, useState } from "react";
import { shortenUrl, lookup } from "./api";

const STORAGE_KEY = "url_shortener_history_v1";

export default function App() {
  const [longUrl, setLongUrl] = useState("");
  const [customCode, setCustomCode] = useState("");
  const [expiresInDays, setExpiresInDays] = useState("");
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  });
  const apiBase = import.meta.env.VITE_API_BASE_URL;
  const publicBase = (import.meta.env.VITE_PUBLIC_BASE_URL || "").replace(/\/+$/,"");

  const canSubmit = useMemo(() => longUrl.trim().length > 0 && !loading, [longUrl, loading]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  }, [history]);

  const onShorten = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setLoading(true);
    try {
      const exp = expiresInDays ? Number(expiresInDays) : undefined;
      const data = await shortenUrl(longUrl.trim(), customCode.trim() || undefined, exp);
      const item = {
        code: data.code,
        longUrl: data.longUrl,
        shortUrl: data.shortUrl || `${publicBase}/${data.code}`,
        createdAt: new Date().toISOString(),
        expiresAt: data.expiresAt
      };
      setHistory([item, ...history].slice(0, 20));
      setLongUrl("");
      setCustomCode("");
      setExpiresInDays("");
    } catch (err) {
      alert(err?.response?.data?.error || "Failed to shorten URL");
    } finally {
      setLoading(false);
    }
  };

  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      alert("Copied!");
    } catch {
      alert("Copy failed");
    }
  };

  const refreshClicks = async (code) => {
    try {
      const data = await lookup(code);
      setHistory(hist =>
        hist.map(h => h.code === code ? { ...h, clicks: data.clicks } : h)
      );
    } catch {
      // ignore
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h1 style={{ marginTop: 0 }}>URL Shortener</h1>
        <form onSubmit={onShorten} style={styles.form}>
          <input
            style={styles.input}
            placeholder="https://example.com/very/long/link"
            value={longUrl}
            onChange={e => setLongUrl(e.target.value)}
            required
          />
          <div style={styles.row}>
            <input
              style={styles.input}
              placeholder="Custom code (optional)"
              value={customCode}
              onChange={e => setCustomCode(e.target.value)}
            />
            <input
              style={styles.input}
              type="number"
              min="1" max="3650"
              placeholder="Expires in days (optional)"
              value={expiresInDays}
              onChange={e => setExpiresInDays(e.target.value)}
            />
          </div>
          <button type="submit" style={styles.button} disabled={!canSubmit}>
            {loading ? "Shortening..." : "Shorten URL"}
          </button>
        </form>

        <p style={{ fontSize: 12, opacity: 0.8 }}>
          API: {apiBase} · Public base: {publicBase}
        </p>
      </div>

      <div style={styles.card}>
        <h2 style={{ marginTop: 0 }}>History</h2>
        {history.length === 0 ? (
          <p>No links yet.</p>
        ) : (
          <div style={{ width: "100%", overflowX: "auto" }}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th>Short</th>
                  <th>Long URL</th>
                  <th>Clicks</th>
                  <th>Expires</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {history.map(item => (
                  <tr key={item.code}>
                    <td>
                      <a href={item.shortUrl} target="_blank" rel="noreferrer">
                        {item.shortUrl}
                      </a>
                    </td>
                    <td style={{ maxWidth: 360, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      <a href={item.longUrl} target="_blank" rel="noreferrer">{item.longUrl}</a>
                    </td>
                    <td>{item.clicks ?? "-"}</td>
                    <td>{item.expiresAt ? new Date(item.expiresAt).toLocaleString() : "-"}</td>
                    <td>
                      <button onClick={() => copy(item.shortUrl)} style={styles.smallBtn}>Copy</button>
                      <button onClick={() => refreshClicks(item.code)} style={styles.smallBtn}>Refresh</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <footer style={{ marginTop: 24, fontSize: 12, opacity: 0.7 }}>
        Built with Vite + React + Express + MongoDB
      </footer>
    </div>
  );
}

const styles = {
  page: { minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", padding: 24, background: "#f6f7fb" },
  card: { width: "100%", maxWidth: 900, background: "#fff", border: "1px solid #eee", borderRadius: 12, padding: 20, marginBottom: 16, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" },
  form: { display: "flex", flexDirection: "column", gap: 12 },
  input: { padding: "12px 14px", border: "1px solid #ddd", borderRadius: 8, outline: "none", fontSize: 14 },
  row: { display: "flex", gap: 12, flexWrap: "wrap" },
  button: { padding: "12px 16px", border: "none", background: "black", color: "white", borderRadius: 8, cursor: "pointer" },
  table: { width: "100%", borderCollapse: "collapse" },
  smallBtn: { padding: "6px 10px", marginRight: 6, border: "1px solid #ddd", background: "#fafafa", borderRadius: 6, cursor: "pointer" }
};
