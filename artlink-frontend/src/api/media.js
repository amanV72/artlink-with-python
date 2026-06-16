import api from './axios';

/**
 * Upload a file to the media service.
 * POST /api/media/upload
 * Returns: { id, url, type, fileName, fileSize }
 */
export const uploadMedia = (file, onProgress) => {
  const formData = new FormData();
  formData.append('file', file);

  return api.post('/api/media/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (event) => {
      if (onProgress && event.total) {
        onProgress(Math.round((event.loaded * 100) / event.total));
      }
    },
  }).then((r) => r.data);
};
