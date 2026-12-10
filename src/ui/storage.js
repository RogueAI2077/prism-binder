/**
 * PrismBinder Client-Side Local Binder Storage (IndexedDB, MIT License)
 * ---------------------------------------------------------------------
 * Stores user-imported cards 100% locally inside the user's own browser
 * (never uploaded to any server), persisting across page reloads on desktop & mobile.
 */

const DB_NAME = 'prism-binder-local-v1';
const STORE_NAME = 'cards';

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadSavedLocalCards() {
  try {
    const db = await openDb();
    if (!db) return [];
    const records = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
    return records
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      .map((rec) => {
        const bgUrl = URL.createObjectURL(rec.blobs.bg);
        const chUrl = URL.createObjectURL(rec.blobs.character);
        const uiUrl = URL.createObjectURL(rec.blobs.ui);
        const stUrl = rec.blobs.structure ? URL.createObjectURL(rec.blobs.structure) : null;
        return {
          ...rec.meta,
          isUserSaved: true,
          layers: { bg: bgUrl, character: chUrl, ui: uiUrl, structure: stUrl },
          thumb: bgUrl,
        };
      });
  } catch {
    return [];
  }
}

export async function saveLocalCard(meta, blobs) {
  const db = await openDb();
  if (!db) return false;
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put({
      id: meta.id,
      createdAt: Date.now(),
      meta,
      blobs,
    });
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteLocalCard(id) {
  const db = await openDb();
  if (!db) return false;
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}
