import imageCompression from 'browser-image-compression';

export async function compressImage(file: File) {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please select a valid image file.');
  }

  return imageCompression(file, {
    maxSizeMB: 0.95,
    maxWidthOrHeight: 1600,
    useWebWorker: true,
    initialQuality: 0.82
  });
}

export async function compressImageForFirestore(file: File) {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please select a valid image file.');
  }

  const compressed = await imageCompression(file, {
    maxSizeMB: 0.55,
    maxWidthOrHeight: 900,
    useWebWorker: true,
    initialQuality: 0.72
  });

  return fileToDataUrl(compressed);
}

function fileToDataUrl(file: File | Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Unable to read compressed image.'));
    reader.readAsDataURL(file);
  });
}
