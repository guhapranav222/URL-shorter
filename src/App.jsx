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
  const publicBase = (import.meta.env.VITE_PUBLIC_BASE_URL || "").replace(/\/+$/, "");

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
        <h1 style={styles.title}>🔗 URL Shortener</h1>
        <form onSubmit={onShorten} style={styles.form}>
          <input
            style={styles.input}
            placeholder="Paste your long URL here..."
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
              placeholder="Expires in days"
              value={expiresInDays}
              onChange={e => setExpiresInDays(e.target.value)}
            />
          </div>
          <button type="submit" style={styles.button} disabled={!canSubmit}>
            {loading ? "⏳ Shortening..." : "✨ Shorten URL"}
          </button>
        </form>

        <p style={styles.apiInfo}>
          API: <b>{apiBase}</b> · Public base: <b>{publicBase}</b>
        </p>
      </div>

      <div style={styles.card}>
        <h2 style={styles.subtitle}>📜 History</h2>
        {history.length === 0 ? (
          <p style={{ color: "#777" }}>No links yet. Shorten one above!</p>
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
                    <td style={styles.longUrlCell}>
                      <a href={item.longUrl} target="_blank" rel="noreferrer">{item.longUrl}</a>
                    </td>
                    <td>{item.clicks ?? "-"}</td>
                    <td>{item.expiresAt ? new Date(item.expiresAt).toLocaleString() : "-"}</td>
                    <td>
                      <button onClick={() => copy(item.shortUrl)} style={styles.smallBtn}>📋 Copy</button>
                      <button onClick={() => refreshClicks(item.code)} style={styles.smallBtn}>🔄 Refresh</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <footer style={styles.footer}>
        🚀 Built with <b>Vite</b> + <b>React</b> + <b>Express</b> + <b>MongoDB</b>
      </footer>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    padding: 24,
    background: "linear-gradient(135deg, #f0f4ff, #ffffff)"
  },
  card: {
    width: "100%",
    maxWidth: 900,
    background: "#fff",
    border: "1px solid #eee",
    borderRadius: 12,
    padding: 24,
    marginBottom: 20,
    boxShadow: "0 4px 20px rgba(0,0,0,0.05)"
  },
  title: {
    marginTop: 0,
    fontSize: 28,
    fontWeight: "bold",
    textAlign: "center",
    color: "#333"
  },
  subtitle: {
    marginTop: 0,
    fontSize: 22,
    fontWeight: "600",
    color: "#444"
  },
  form: { display: "flex", flexDirection: "column", gap: 12 },
  input: {
    padding: "12px 14px",
    border: "1px solid #ddd",
    borderRadius: 8,
    outline: "none",
    fontSize: 14,
    transition: "0.2s",
    flex: 1
  },
  row: { display: "flex", gap: 12, flexWrap: "wrap" },
  button: {
    padding: "12px 16px",
    border: "none",
    background: "linear-gradient(135deg, #4b6cb7, #182848)",
    color: "white",
    fontSize: 16,
    borderRadius: 8,
    cursor: "pointer",
    fontWeight: "bold",
    transition: "0.2s"
  },
  apiInfo: { fontSize: 12, opacity: 0.7, marginTop: 10 },
  table: {
    width: "100%",
    borderCollapse: "collapse"
  },
  longUrlCell: {
    maxWidth: 360,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap"
  },
  smallBtn: {
    padding: "6px 10px",
    marginRight: 6,
    border: "1px solid #ddd",
    background: "#fafafa",
    borderRadius: 6,
    cursor: "pointer",
    fontSize: 12,
    transition: "0.2s"
  },
  footer: { marginTop: 24, fontSize: 12, opacity: 0.7 }
};
