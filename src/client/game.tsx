// TEMPORARY playtest probe UI. Lives only on debug/playtest-probe; never merge.
import './index.css';

import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { showToast } from '@devvit/web/client';

type Log = { label: string; status: number; body: unknown };

const call = async (
  label: string,
  path: string,
  body?: unknown
): Promise<Log> => {
  const init: RequestInit =
    body === undefined
      ? { method: 'GET' }
      : {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        };
  const res = await fetch(path, init);
  const text = await res.text();
  let parsed: unknown = text;
  try {
    parsed = JSON.parse(text);
  } catch {
    // keep raw text
  }
  return { label, status: res.status, body: parsed };
};

const questionIdOf = (log: Log | undefined): string => {
  const body = log?.body;
  if (body && typeof body === 'object' && 'question' in body) {
    const q = body.question;
    if (q && typeof q === 'object' && 'id' in q && typeof q.id === 'string') {
      return q.id;
    }
  }
  return '';
};

export const App = () => {
  const [logs, setLogs] = useState<Log[]>([]);
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<Log>) => {
    setBusy(true);
    try {
      const log = await fn();
      setLogs((prev) => [...prev, log]);
    } catch (error) {
      setLogs((prev) => [
        ...prev,
        { label: 'client error', status: 0, body: String(error) },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const lastState = [...logs].reverse().find((l) => l.label === 'state');
  const output = JSON.stringify(logs, null, 2);

  const copy = async () => {
    await navigator.clipboard.writeText(output);
    showToast('Copied results');
  };

  const button =
    'px-3 py-2 rounded bg-[#d93900] text-white disabled:opacity-50 cursor-pointer';

  return (
    <div className="p-3 flex flex-col gap-2 min-h-screen bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100">
      <h1 className="font-bold">Playtest probe (temporary)</h1>
      <div className="flex flex-wrap gap-2">
        <button
          className={button}
          disabled={busy}
          onClick={() => run(() => call('probe', '/api/debug-probe'))}
        >
          1. Run probe
        </button>
        <button
          className={button}
          disabled={busy}
          onClick={() => run(() => call('state', '/api/state'))}
        >
          2. Get state
        </button>
        <button
          className={button}
          disabled={busy || !questionIdOf(lastState)}
          onClick={() =>
            run(() =>
              call('guess', '/api/guess', {
                questionId: questionIdOf(lastState),
                exists: true,
              })
            )
          }
        >
          3. Guess "exists"
        </button>
        <button
          className={button}
          disabled={busy || !questionIdOf(lastState)}
          onClick={() =>
            run(() =>
              call('repeat guess', '/api/guess', {
                questionId: questionIdOf(lastState),
                exists: true,
              })
            )
          }
        >
          4. Repeat same guess
        </button>
        <button
          className={button}
          disabled={busy}
          onClick={() => run(() => call('new game', '/api/new-game', {}))}
        >
          5. New game
        </button>
        <button className={button} disabled={!logs.length} onClick={copy}>
          Copy results
        </button>
      </div>
      <pre className="text-xs whitespace-pre-wrap break-all border rounded p-2 overflow-auto">
        {busy ? 'Working…\n' : ''}
        {output}
      </pre>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
