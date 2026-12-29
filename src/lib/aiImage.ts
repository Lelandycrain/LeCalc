export interface PreparedAiImage {
  dataUrl: string;
  mimeType: string;
  width: number;
  height: number;
  bytes: number;
}

function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('图片读取失败，请重新选择。'));
    reader.readAsDataURL(blob);
  });
}

/** Downscale and re-encode a photo for cloud AI. The original file never leaves this function. */
export async function prepareAiImage(file: File): Promise<PreparedAiImage> {
  if (!file.type.startsWith('image/')) throw new Error('请选择图片文件（JPG、PNG 等）。');
  if (file.size > 25 * 1024 * 1024) throw new Error('图片超过 25 MB，请先压缩或裁剪后再试。');
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('这张图片无法读取，请换一张图片。'));
      element.src = objectUrl;
    });
    const maxSide = 1600;
    const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('当前环境无法处理图片。');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(image, 0, 0, width, height);
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.86));
    if (!blob) throw new Error('图片压缩失败，请换一张图片。');
    const dataUrl = await readAsDataUrl(blob);
    return { dataUrl, mimeType: 'image/jpeg', width, height, bytes: blob.size };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
