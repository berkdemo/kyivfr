export async function getJson<T>(url: string, timeout = 15000): Promise<T> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), timeout);
  try {
    const res = await fetch(url, { signal: abort.signal, headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(`${res.status} from ${url}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}
