import type { CompressedPhoto } from '../types';

const MAX_DIMENSION = 1200;
const TARGET_MAX_BYTES = 500 * 1024; // ~500KB ceiling
const TARGET_GOOD_BYTES = 350 * 1024; // ~350KB ideal

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Could not read image "${file.name}".`));
    };
    img.src = url;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

export function calculateScaledDimensions(
  width: number,
  height: number,
  maxSide = MAX_DIMENSION
): { width: number; height: number } {
  if (width <= maxSide && height <= maxSide) {
    return { width, height };
  }
  if (width >= height) {
    return {
      width: maxSide,
      height: Math.max(1, Math.round((height / width) * maxSide)),
    };
  }
  return {
    width: Math.max(1, Math.round((width / height) * maxSide)),
    height: maxSide,
  };
}

/**
 * Compresses an uploaded image file directly in the browser using HTML5 Canvas.
 * Resizes to max 1200px on the longest side and converts to WebP (JPEG fallback),
 * targeting roughly 350KB–500KB per photo before uploading to Supabase Storage.
 */
export async function compressPhotoFile(file: File): Promise<CompressedPhoto> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file.');
  }

  const img = await loadImageFromFile(file);
  const originalBytes = file.size;

  const { width, height } = calculateScaledDimensions(img.naturalWidth, img.naturalHeight, MAX_DIMENSION);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Your browser could not prepare the image canvas.');
  }
  ctx.drawImage(img, 0, 0, width, height);

  // Detect WebP encoding support; fall back gracefully to JPEG if needed
  let mimeType = 'image/webp';
  let testBlob = await canvasToBlob(canvas, mimeType, 0.82);
  if (!testBlob || testBlob.type !== 'image/webp') {
    mimeType = 'image/jpeg';
    testBlob = await canvasToBlob(canvas, mimeType, 0.82);
  }

  let bestBlob = testBlob;
  const qualitySteps = [0.76, 0.68, 0.6, 0.52, 0.44];

  if (bestBlob && bestBlob.size > TARGET_MAX_BYTES) {
    for (const q of qualitySteps) {
      const candidate = await canvasToBlob(canvas, mimeType, q);
      if (!candidate) continue;
      bestBlob = candidate;
      if (candidate.size <= TARGET_GOOD_BYTES || candidate.size <= TARGET_MAX_BYTES) {
        break;
      }
    }
  }

  // Final safety pass: downscale to 960px if still large
  if (bestBlob && bestBlob.size > TARGET_MAX_BYTES) {
    const smaller = calculateScaledDimensions(width, height, 960);
    const smallCanvas = document.createElement('canvas');
    smallCanvas.width = smaller.width;
    smallCanvas.height = smaller.height;
    const smallCtx = smallCanvas.getContext('2d');
    if (smallCtx) {
      smallCtx.drawImage(canvas, 0, 0, smaller.width, smaller.height);
      const smallerBlob = await canvasToBlob(smallCanvas, mimeType, 0.62);
      if (smallerBlob && smallerBlob.size < bestBlob.size) {
        bestBlob = smallerBlob;
      }
    }
  }

  if (!bestBlob) {
    throw new Error('Image compression failed. Try a different photo.');
  }

  const previewUrl = URL.createObjectURL(bestBlob);
  return {
    id: crypto.randomUUID(),
    blob: bestBlob,
    previewUrl,
    originalBytes,
    compressedBytes: bestBlob.size,
    mimeType,
    width,
    height,
  };
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not convert compressed photo.'));
    reader.readAsDataURL(blob);
  });
}
