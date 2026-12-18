let db: Promise<IDBDatabase | null> | undefined;
function openCities() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open("riverward", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("cities");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }).catch(() => null);
}
export async function slot(
  key: string,
  value?: string,
): Promise<string | undefined> {
  const conn = await (db ??= openCities());
  if (!conn) {
    const k = "riverward:" + key;
    if (value) localStorage.setItem(k, value);
    return localStorage.getItem(k) ?? undefined;
  }
  return new Promise((resolve, reject) => {
    const tx = conn.transaction("cities", value ? "readwrite" : "readonly"),
      store = tx.objectStore("cities");
    const req = value ? store.put(value, key) : store.get(key);
    tx.oncomplete = () => resolve(value ?? req.result);
    tx.onabort = () => reject(tx.error);
  });
}
