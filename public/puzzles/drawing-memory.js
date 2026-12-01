export const DRAWING_FAREWELL = "It's been great making these memories together, here's to many more!!";

function drawingRequest(friend, action) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('puzzled-pint-memories', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('drawings');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const transaction = db.transaction('drawings', action ? 'readwrite' : 'readonly');
      const store = transaction.objectStore('drawings');
      const request = action ? store.put(action, friend) : store.get(friend);
      transaction.oncomplete = () => { db.close(); resolve(request.result ?? null); };
      transaction.onabort = () => { db.close(); reject(transaction.error); };
    };
  });
}

export const readDrawing = friend => drawingRequest(friend);
export const saveDrawing = (friend, png) => drawingRequest(friend, png);
