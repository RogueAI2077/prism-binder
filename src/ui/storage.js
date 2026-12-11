/**
 * PrismBinder Client-Side Personal Vault Storage (IndexedDB + JSON Backup, MIT License)
 * -------------------------------------------------------------------------------------
 * Stores user-imported cards, posters, brand passes & custom backs 100% locally inside
 * the user's own browser (zero cloud upload), persisting across reloads + JSON export/import.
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

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

async function dataUrlToBlob(dataUrl) {
  const res = await fetch(dataUrl);
  return res.blob();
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
        const backUrl = rec.blobs.back ? URL.createObjectURL(rec.blobs.back) : null;
        return {
          ...rec.meta,
          category: rec.meta.category || 'local',
          isUserSaved: true,
          ...(backUrl ? { back: backUrl } : {}),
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

export async function exportLocalVaultJson() {
  const db = await openDb();
  if (!db) return null;
  const records = await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
  const items = [];
  for (const rec of records) {
    const encodedBlobs = {};
    for (const key of ['bg', 'character', 'ui', 'structure', 'back']) {
      if (rec.blobs?.[key]) encodedBlobs[key] = await blobToDataUrl(rec.blobs[key]);
    }
    items.push({ id: rec.id, createdAt: rec.createdAt, meta: rec.meta, blobs: encodedBlobs });
  }
  return JSON.stringify({ schema: 'prism-binder-vault-v1', exportedAt: new Date().toISOString(), items }, null, 2);
}

export async function importLocalVaultJson(jsonText) {
  const parsed = JSON.parse(jsonText);
  if (!parsed || !Array.isArray(parsed.items)) throw new Error('Invalid PrismBinder vault JSON');
  let count = 0;
  for (const item of parsed.items) {
    if (!item?.meta?.id || !item?.blobs?.bg || !item?.blobs?.character || !item?.blobs?.ui) continue;
    const blobs = {};
    for (const key of ['bg', 'character', 'ui', 'structure', 'back']) {
      if (item.blobs[key]) blobs[key] = await dataUrlToBlob(item.blobs[key]);
    }
    await saveLocalCard(item.meta, blobs);
    count += 1;
  }
  return count;
}
