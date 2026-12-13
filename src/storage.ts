import type { Persisted } from '../shared/model';
interface Bridge {
  setTheme?(theme: 'light' | 'dark' | 'system'): Promise<void>;
  load(): Promise<Persisted | null>; save(state: Persisted): Promise<void>;
  putFile(id: string, bytes: Uint8Array): Promise<void>; getFile(id: string): Promise<Uint8Array | null>;
  removeFile(id: string): Promise<void>; openExternal(url: string): Promise<void>;
  saveReport?(format: 'csv' | 'pdf', filename: string, content: string): Promise<boolean>;
  aiSettings?(): Promise<{ provider: 'openai' | 'anthropic' | 'gemini'; model: string; hasKey: boolean }>;
  aiSave?(provider: 'openai' | 'anthropic' | 'gemini', model: string, key: string): Promise<{ provider: string; model: string; hasKey: boolean }>;
  aiRemoveKey?(provider: string): Promise<void>;
  aiTest?(): Promise<boolean>;
  aiGenerate?(id: string, task: string, scope: 'card' | 'page' | 'triage' | 'project', context: string): Promise<{ text: string; items: string[] }>;
  aiCancel?(id: string): Promise<void>;
  mcpList?(): Promise<Array<{ id: string; name: string; type: 'stdio' | 'http'; command: string; args: string[]; url: string; enabled: boolean; hasToken: boolean }>>;
  mcpSave?(config: object): Promise<object>;
  mcpRemove?(id: string): Promise<void>;
  mcpTools?(id: string): Promise<Array<{ name: string; description: string; inputSchema: object }>>;
  mcpCall?(id: string, name: string, args: object): Promise<string>;
}
declare global { interface Window { pano?: Bridge } }
let dbPromise: Promise<IDBDatabase> | null = null;
function database() {
  return dbPromise ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('pano-v1', 1);
    request.onupgradeneeded = () => { request.result.createObjectStore('state'); request.result.createObjectStore('files'); };
    request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
  });
}
async function access<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode); const req = fn(tx.objectStore(store)); let result: T;
    req.onsuccess = () => { result = req.result; };
    tx.oncomplete = () => resolve(result); tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error);
  });
}
export const storage: Bridge = {
  load: () => window.pano ? window.pano.load() : access('state', 'readonly', s => s.get('current')),
  save: state => window.pano ? window.pano.save(state) : access('state', 'readwrite', s => s.put(state, 'current')),
  putFile: (id, bytes) => window.pano ? window.pano.putFile(id, bytes) : access('files', 'readwrite', s => s.put(bytes, id)),
  getFile: id => window.pano ? window.pano.getFile(id) : access('files', 'readonly', s => s.get(id)),
  removeFile: id => window.pano ? window.pano.removeFile(id) : access('files', 'readwrite', s => s.delete(id)),
  openExternal: async url => { if (window.pano) await window.pano.openExternal(url); else window.open(url, '_blank', 'noopener,noreferrer'); },
};
