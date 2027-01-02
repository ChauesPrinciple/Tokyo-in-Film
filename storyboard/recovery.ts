// The active board and its image set are replaced in one transaction. A failed
// write, including a quota error, must leave the last complete draft intact.
const BOARD = "boards", IMAGES = "images", CURRENT = "current";
const keys = new WeakMap<Blob, string>();
let connection: IDBDatabase | undefined;

function open(): Promise<IDBDatabase> {
  if (connection) return Promise.resolve(connection);
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("manga-board", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(BOARD);
      request.result.createObjectStore(IMAGES);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Draft database busy"));
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = db.onclose = () => {
        db.close();
        if (connection === db) connection = undefined;
      };
      connection = db;
      resolve(db);
    };
  });
}

function complete(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error || new Error("Autosave interrupted"));
  });
}

// An imported project can reuse the same file names for different images.
// The browser copy uses immutable keys distinct from those project names.
function imageKey(blob: Blob): string {
  let key = keys.get(blob);
  if (!key) {
    key = crypto.getRandomValues(new Uint32Array(4)).join("-");
    keys.set(blob, key);
  }
  return key;
}

export async function writeDraft(board: { images: Record<string, Blob> }, leaving: boolean): Promise<void> {
  const blobs = new Map<string, Blob>();
  const refs = Object.fromEntries(Object.entries(board.images).map(([id, blob]) => {
    const key = imageKey(blob);
    blobs.set(key, blob);
    return [id, key];
  }));
  const db = connection ?? await open();
  const tx = db.transaction([BOARD, IMAGES], "readwrite");
  const done = complete(tx), images = tx.objectStore(IMAGES);
  let failure: unknown;
  const commit = (stored?: Set<IDBValidKey>) => {
    try {
      if (!stored) images.clear();
      else for (const key of stored) if (!blobs.has(String(key))) images.delete(key);
      for (const [key, blob] of blobs) if (!stored?.has(key)) images.put(blob, key);
      tx.objectStore(BOARD).put({ ...board, images: refs }, CURRENT);
      tx.commit?.();
    } catch (error) {
      // Synchronous clone failures must roll back deletions too.
      failure = error;
      tx.abort();
    }
  };
  if (leaving) {
    // A document being discarded may never receive getAllKeys. Issue every
    // write and request the atomic commit before the pagehide handler exits.
    commit();
  } else {
    // Only the small board record changes during a crop, note edit or retime.
    // Check keys inside this transaction, since another tab can also save.
    const list = images.getAllKeys();
    list.onsuccess = () => commit(new Set(list.result));
  }
  return done.catch(error => { throw failure || error; });
}

export async function readDraft(): Promise<Record<string, unknown> | undefined> {
  const db = await open();
  const tx = db.transaction([BOARD, IMAGES], "readonly");
  const done = complete(tx), request = tx.objectStore(BOARD).get(CURRENT);
  let board: Record<string, unknown> | undefined;
  request.onsuccess = () => {
    const data = request.result;
    if (!data) return;
    const images: Record<string, Blob> = Object.create(null);
    board = { ...data, images };
    for (const [id, key] of Object.entries(data.images || {})) {
      if (typeof key !== "string") continue;
      const image = tx.objectStore(IMAGES).get(key);
      image.onsuccess = () => {
        if (image.result instanceof Blob) {
          keys.set(image.result, key);
          images[id] = image.result;
        }
      };
    }
  };
  await done;
  return board;
}
