import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { DemoDataRepository } from './repository';
import { type DemoSession, emptySession } from './model';
interface DemoContext { session: DemoSession | null; error: string; busy: boolean; run: (fn: (s: DemoSession) => DemoSession) => Promise<boolean>; reset: () => Promise<boolean> }
const Context = createContext<DemoContext>(null!);
export const useDemo = () => useContext(Context);
export function DemoSessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<DemoSession | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const repository = useRef<DemoDataRepository | null>(null);
  const channel = useRef<BroadcastChannel | null>(null);
  const lock = useRef(false);
  useEffect(() => {
    let active = true;
    const refresh = () => repository.current?.read().then(value => { if (active) setSession(value); }).catch(e => { if (active) setError(String(e.message)); });
    try {
      repository.current = new DemoDataRepository();
      if (typeof BroadcastChannel !== 'undefined') {
        channel.current = new BroadcastChannel('aladay-demo-v1');
        channel.current.onmessage = refresh;
      }
      refresh();
    } catch { setError('Armazenamento indisponível. Habilite os dados deste site para simular.'); }
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => { active = false; channel.current?.close(); window.removeEventListener('focus', refresh); document.removeEventListener('visibilitychange', refresh); };
  }, []);
  const run = async (fn: (s: DemoSession) => DemoSession) => {
    if (lock.current || !repository.current || !session) return false;
    lock.current = true; setBusy(true); setError('');
    try {
      const expectedSession = session.sessionId;
      const value = await repository.current.update(current => {
        if (current.sessionId !== expectedSession) throw new Error('A demonstração foi reiniciada em outra aba. Atualize a página.');
        return fn(current);
      });
      setSession(value); channel.current?.postMessage('changed'); return true;
    } catch (e) { setError(e instanceof Error ? e.message : 'Falha na simulação.'); return false; }
    finally { lock.current = false; setBusy(false); }
  };
  return <Context.Provider value={{ session, error, busy, run, reset: () => run(() => emptySession()) }}>{children}</Context.Provider>;
}
