import { vi } from 'vitest';

type Buffer = { Blob: typeof Blob; File: typeof File };

// jsdom's FormData and File can't travel through Node's fetch, and Node can't parse a multipart
// body back while File is jsdom's, so a test that uploads swaps in Node's own for both.
export async function nodeUploads() {
  const buffer = (await import(/* @vite-ignore */ `node:${'buffer'}`)) as Buffer;
  vi.stubGlobal('Blob', buffer.Blob);
  vi.stubGlobal('File', buffer.File);
  const body = '--b\r\nContent-Disposition: form-data; name="a"\r\n\r\n1\r\n--b--\r\n';
  const form = await new Response(body, {
    headers: { 'content-type': 'multipart/form-data; boundary=b' },
  }).formData();
  vi.stubGlobal('FormData', form.constructor);
}
