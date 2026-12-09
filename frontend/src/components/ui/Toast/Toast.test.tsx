import { act, fireEvent, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ToastProvider } from './ToastProvider';
import { useToast } from './useToast';

function Trigger({ undo }: { undo?: () => void }) {
  const toast = useToast();
  return (
    <button type="button" onClick={() => toast('BUG-007 moved to Fixed', undo ? { undo } : {})}>
      Move
    </button>
  );
}

function wait(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

function renderToast(undo?: () => void) {
  render(
    <ToastProvider>
      <Trigger {...(undo ? { undo } : {})} />
    </ToastProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Move' }));
}

function Closing({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const close = useRef(() => {});
  return (
    <>
      <button
        type="button"
        onClick={() => (close.current = toast('a.png removed', { undo: () => {}, onClose }))}
      >
        Remove
      </button>
      <button type="button" onClick={() => close.current()}>
        Close
      </button>
      <button type="button" onClick={() => toast('Screenshot attached')}>
        Attach
      </button>
    </>
  );
}

function renderClosing() {
  const onClose = vi.fn();
  render(
    <ToastProvider>
      <Closing onClose={onClose} />
    </ToastProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
  return onClose;
}

describe('Toast', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('announces politely and clears after 2.6s', () => {
    renderToast();

    expect(screen.getByRole('status')).toHaveTextContent('BUG-007 moved to Fixed');
    wait(2599);
    expect(screen.getByRole('status')).toHaveTextContent('BUG-007 moved to Fixed');
    wait(1);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('offers Undo for 6s', () => {
    const undo = vi.fn();
    renderToast(undo);

    wait(5000);
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));

    expect(undo).toHaveBeenCalledOnce();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('waits while the pointer rests on it', () => {
    renderToast();
    const toast = screen.getByText('BUG-007 moved to Fixed').parentElement as HTMLElement;

    wait(2000);
    fireEvent.pointerEnter(toast);
    wait(10000);
    expect(screen.getByRole('status')).toHaveTextContent('BUG-007 moved to Fixed');

    fireEvent.pointerLeave(toast);
    wait(600);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('needs a provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Trigger />)).toThrow('useToast needs a ToastProvider above it');
  });

  it('closes when it times out, not before', () => {
    const onClose = renderClosing();

    wait(5999);
    expect(onClose).not.toHaveBeenCalled();
    wait(1);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('closes when another toast replaces it', () => {
    const onClose = renderClosing();

    fireEvent.click(screen.getByRole('button', { name: 'Attach' }));
    expect(onClose).toHaveBeenCalledOnce();
    expect(screen.getByRole('status')).toHaveTextContent('Screenshot attached');
  });

  it('doesn’t close after Undo', () => {
    const onClose = renderClosing();

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    wait(7000);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes when its caller closes it', () => {
    const onClose = renderClosing();

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledOnce();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('leaves the next toast alone when an old one is closed', () => {
    renderClosing();

    fireEvent.click(screen.getByRole('button', { name: 'Attach' }));
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.getByRole('status')).toHaveTextContent('Screenshot attached');
  });
});
