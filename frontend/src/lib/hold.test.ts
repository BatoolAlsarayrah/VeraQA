import { afterEach, describe, expect, it, vi } from 'vitest';

import { hold, settled } from './hold';

afterEach(() => vi.restoreAllMocks());

describe('hold', () => {
  it('sends once, and only when asked', async () => {
    const run = vi.fn(() => Promise.resolve('sent'));
    const held = hold('a', run, () => undefined);

    expect(run).not.toHaveBeenCalled();
    await expect(held.send()).resolves.toBe('sent');
    await held.send();
    expect(run).toHaveBeenCalledTimes(1);
    expect(held.cancel()).toBe(false);
  });

  it('never sends once cancelled', async () => {
    const run = vi.fn(() => Promise.resolve());
    const held = hold('b', run, () => undefined);

    expect(held.cancel()).toBe(true);
    await held.send();
    window.dispatchEvent(new Event('pagehide'));
    expect(run).not.toHaveBeenCalled();
  });

  it('sends at once when the page is hidden or closed, and tells the caller', () => {
    const onFlush = vi.fn();
    const run = vi.fn(() => Promise.resolve());
    hold('c', run, onFlush);
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));

    expect(run).toHaveBeenCalledTimes(1);
    expect(onFlush).toHaveBeenCalledWith(expect.any(Promise));
    window.dispatchEvent(new Event('pagehide'));
    expect(onFlush).toHaveBeenCalledTimes(1);
  });

  it('sends requests for one key in the order they were made', async () => {
    const order: string[] = [];
    let finishFirst = () => undefined as void;
    const first = hold(
      'd',
      () =>
        new Promise<void>((resolve) => {
          finishFirst = () => {
            order.push('first');
            resolve();
          };
        }),
      () => undefined,
    );
    const second = hold(
      'd',
      () => {
        order.push('second');
        return Promise.resolve();
      },
      () => undefined,
    );

    const sending = [first.send(), second.send()];
    await Promise.resolve();
    expect(order).toEqual([]);
    finishFirst();
    await Promise.all(sending);
    expect(order).toEqual(['first', 'second']);
  });

  it('still sends the next request when the one before it fails', async () => {
    const first = hold(
      'e',
      () => Promise.reject(new Error('409')),
      () => undefined,
    );
    const second = hold(
      'e',
      () => Promise.resolve('ok'),
      () => undefined,
    );

    await expect(first.send()).rejects.toThrow('409');
    await expect(second.send()).resolves.toBe('ok');
  });
});

describe('settled', () => {
  it('waits for requests still held or on their way under the key, and nothing else', async () => {
    let answer = () => undefined as void;
    const sent = hold(
      'f',
      () => new Promise<void>((resolve) => (answer = resolve)),
      () => undefined,
    );
    const later = hold(
      'f',
      () => Promise.resolve(),
      () => undefined,
    );
    const other = hold(
      'g',
      () => Promise.resolve(),
      () => undefined,
    );
    let done = false;
    void settled('f').then(() => (done = true));

    void sent.send();
    await Promise.resolve();
    expect(done).toBe(false);
    answer();
    later.cancel();
    await vi.waitFor(() => expect(done).toBe(true));
    other.cancel();
    await expect(settled('none')).resolves.toBeUndefined();
  });
});
