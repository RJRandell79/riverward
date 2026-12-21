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
  insertOnly = false,
): Promise<string | undefined> {
  const conn = await (db ??= openCities());
  if (!conn) {
    const k = "riverward:" + key;
    if (insertOnly && localStorage.getItem(k) !== null)
      throw Error("Occupied slot");
    if (value) localStorage.setItem(k, value);
    return localStorage.getItem(k) ?? undefined;
  }
  return new Promise((resolve, reject) => {
    const tx = conn.transaction("cities", value ? "readwrite" : "readonly"),
      store = tx.objectStore("cities");
    // add rejects a stale choice if another tab filled the slot since the menu opened.
    const req = !value
      ? store.get(key)
      : insertOnly
        ? store.add(value, key)
        : store.put(value, key);
    tx.oncomplete = () => resolve(value ?? req.result);
    tx.onabort = () => reject(tx.error);
  });
}
