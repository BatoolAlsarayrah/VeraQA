import '@testing-library/jest-dom/vitest';

import { cleanup, configure } from '@testing-library/react';
import { afterEach, expect } from 'vitest';

import { forgetSession, setPageTitle } from '@/lib';

// Route tests load the whole app and mock server; a full parallel run can outlast the 1s default.
configure({ asyncUtilTimeout: 3000 });

if (typeof window !== 'undefined') {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return;
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
  HTMLElement.prototype.showPopover = function showPopover(this: HTMLElement) {
    this.dataset.popoverOpen = '';
    this.dispatchEvent(Object.assign(new Event('toggle'), { newState: 'open' }));
  };
  HTMLElement.prototype.hidePopover = function hidePopover(this: HTMLElement) {
    delete this.dataset.popoverOpen;
    this.dispatchEvent(Object.assign(new Event('toggle'), { newState: 'closed' }));
  };
  window.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

const duplicateKeys: string[] = [];
const logError = console.error.bind(console);
console.error = (...args: unknown[]) => {
  if (args.some((arg) => String(arg).includes('two children with the same key'))) {
    duplicateKeys.push(args.map(String).join(' '));
  }
  logError(...args);
};

afterEach(() => {
  const found = duplicateKeys.splice(0);
  expect(found, 'React warned about duplicate keys').toEqual([]);
});

afterEach(() => {
  cleanup();
  forgetSession();
  setPageTitle(null);
  if (typeof window === 'undefined') return;
  localStorage.clear();
  sessionStorage.clear();
  document.title = '';
  document.documentElement.removeAttribute('data-theme');
});
