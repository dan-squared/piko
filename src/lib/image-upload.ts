/**
 * Compresses an uploaded image file in the browser using an offscreen canvas
 * so venue covers and menu item thumbnails stay tiny (~30-80KB), load fast on
 * mobile data, and cost $0 in external object storage.
 */
export async function compressImageFile(
  file: File,
  options: { maxWidth?: number; maxHeight?: number; quality?: number } = {}
): Promise<string> {
  const { maxWidth = 960, maxHeight = 960, quality = 0.78 } = options;

  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (JPG, PNG, or WebP).');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode this image format.'));
    el.src = dataUrl;
  });

  let { width, height } = img;
  const ratio = Math.min(1, maxWidth / width, maxHeight / height);
  width = Math.max(1, Math.round(width * ratio));
  height = Math.max(1, Math.round(height * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is unavailable in this browser.');

  ctx.drawImage(img, 0, 0, width, height);

  // Prefer WebP when supported; fall back to JPEG
  let compressed = canvas.toDataURL('image/webp', quality);
  if (!compressed.startsWith('data:image/webp')) {
    compressed = canvas.toDataURL('image/jpeg', quality);
  }

  if (compressed.length > 350_000) {
    compressed = canvas.toDataURL('image/jpeg', 0.65);
  }

  return compressed;
}
