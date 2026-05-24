// Thin wrapper around @vercel/blob so controllers don't import the SDK directly.
import { put, del } from '@vercel/blob';

export function blobTokenConfigured() {
  return !!process.env.BLOB_READ_WRITE_TOKEN;
}

export async function uploadBlob(path, buffer, contentType) {
  if (!blobTokenConfigured()) throw new Error('BLOB_READ_WRITE_TOKEN is not configured.');
  return put(path, buffer, {
    access: 'public',
    contentType,
    token: process.env.BLOB_READ_WRITE_TOKEN,
  });
}

export async function deleteBlob(url) {
  if (!blobTokenConfigured()) return;
  await del(url, { token: process.env.BLOB_READ_WRITE_TOKEN });
}
