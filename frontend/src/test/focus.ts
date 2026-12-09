// Reads the focused page title without a role query, which is slow on a long page.
export function focusedTitle() {
  const active = document.activeElement;
  return active?.tagName === 'H1' ? active.textContent : null;
}
