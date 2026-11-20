import { emptySession, type DemoSession } from './model';
// Separate browser-only database: never imported by operational services.
export class DemoDataRepository {
  private db: Promise<IDBDatabase>;
  constructor() {
    this.db = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('aladay-demo-v1', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('session');
      request.onsuccess = () => { request.result.onversionchange = () => request.result.close(); resolve(request.result); };
      request.onblocked = () => reject(new Error('Armazenamento bloqueado.'));
      request.onerror = () => reject(new Error('Armazenamento indisponível. Habilite os dados deste site para simular.'));
    }).catch(() => { throw new Error('Armazenamento indisponível. Habilite os dados deste site para simular.'); });
  }
  async update(transform: (value: DemoSession) => DemoSession): Promise<DemoSession> {
    const db = await this.db;
    return new Promise((resolve, reject) => {
      const transaction = db.transaction('session', 'readwrite');
      const store = transaction.objectStore('session');
      let result: DemoSession;
      let error: unknown;
      const request = store.get('current');
      request.onsuccess = () => {
        try {
          const current = request.result ?? emptySession();
          if (!current.sessionId || !Array.isArray(current.cart) || !Array.isArray(current.orders)) throw new Error('Dados da simulação inválidos. Limpe os dados deste site.');
          result = transform(current);
          store.put(result, 'current');
        } catch (caught) { error = caught; transaction.abort(); }
      };
      transaction.oncomplete = () => resolve(result);
      transaction.onabort = transaction.onerror = () => reject(error || new Error('Não foi possível salvar a simulação. Tente novamente.'));
    });
  }
  read() { return this.update(value => value); }
}
