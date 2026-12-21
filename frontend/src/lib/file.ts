export function saveFile(blob: Blob, name: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  // Some browsers start the download after click() returns, so the URL is freed a moment later.
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
