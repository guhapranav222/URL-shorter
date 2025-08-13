import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 10000
});

export async function shortenUrl(longUrl, customCode, expiresInDays) {
  const { data } = await api.post("/shorten", { longUrl, customCode, expiresInDays });
  return data; // { code, longUrl, shortUrl, expiresAt }
}

export async function lookup(code) {
  const { data } = await api.get(`/lookup/${code}`);
  return data;
}
