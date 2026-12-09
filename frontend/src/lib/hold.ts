const queues = new Map<string, Promise<unknown>>();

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
    queues.set(key, done);
    void done.then(() => {
      if (queues.get(key) === done) queues.delete(key);
    });
    return current;
  }

  function cancel() {
    if (!waiting) return false;
    settle();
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
