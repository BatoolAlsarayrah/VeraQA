export function pause(ms: number) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve();
  return new Promise((done) => setTimeout(done, ms));
}
