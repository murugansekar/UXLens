import { uploadBlob, blobTokenConfigured } from '../services/blob.service.js';

export async function uploadImage(req, res) {
  if (!blobTokenConfigured()) {
    return res.status(500).json({ error: 'BLOB_READ_WRITE_TOKEN is not configured on the server.' });
  }
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded. Use field name "file".' });
  }
  try {
    const safeName = req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const blob = await uploadBlob(`uploads/${Date.now()}-${safeName}`, req.file.buffer, req.file.mimetype);
    res.status(201).json({
      url: blob.url, pathname: blob.pathname,
      size: req.file.size, contentType: req.file.mimetype,
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
}
