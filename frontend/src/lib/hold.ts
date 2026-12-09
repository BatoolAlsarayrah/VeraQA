const queues = new Map<string, Promise<unknown>>();
const open = new Map<string, Set<Promise<void>>>();

export type Held<T> = {
  send: () => Promise<T | undefined>;
  cancel: () => boolean;
  flush: () => void;
};

// A change shows at once, but its request waits for the Undo toast to close, so Undo needs no
// restore endpoint. Hiding or closing the tab sends it at once (the request should use
// keepalive), and onFlush lets the caller close its toast. Requests with the same key go out in
// order, so quick moves of one item reach the server as they were made.
export function hold<T>(
  key: string,
  run: () => Promise<T>,
  onFlush: (sending: Promise<T | undefined>) => void,
): Held<T> {
  let waiting = true;
  let sending: Promise<T | undefined> | null = null;
  let finish: () => void = () => undefined;
  const finished = new Promise<void>((resolve) => (finish = resolve));
  const mine = open.get(key) ?? new Set();
  open.set(key, mine.add(finished));
  void finished.then(() => {
    mine.delete(finished);
    if (mine.size === 0 && open.get(key) === mine) open.delete(key);
  });

  const settle = () => {
    waiting = false;
    window.removeEventListener('pagehide', flush);
    document.removeEventListener('visibilitychange', hidden);
  };

  function send() {
    if (sending) return sending;
    if (!waiting) return Promise.resolve(undefined);
    settle();
    const before = queues.get(key);
    const current = before ? before.then(run) : new Promise<T>((resolve) => resolve(run()));
    sending = current;
    const done = current.catch(() => undefined);
    void done.then(finish);
    queues.set(key, done);
    void done.then(() => {
      if (queues.get(key) === done) queues.delete(key);
    });
    return current;
  }

  function cancel() {
    if (!waiting) return false;
    settle();
    finish();
    return true;
  }

  function flush() {
    if (waiting) onFlush(send());
  }

  function hidden() {
    if (document.visibilityState === 'hidden') flush();
  }

  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', hidden);
  return { send, cancel, flush };
}

// Resolves once every request held under this key has been sent and answered, or cancelled, so a
// fresh read can't overtake a change that's still on its way.
export async function settled(key: string) {
  await Promise.all([...(open.get(key) ?? [])]);
}
