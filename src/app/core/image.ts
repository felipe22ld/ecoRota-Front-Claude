/** Maior lado da foto enviada, em pixels. Fotos de celular ficam com ~200–400 KB. */
const MAX_SIDE = 1280;
const JPEG_QUALITY = 0.8;
/** Limite da API (FotoSolicitacao.TamanhoMaximoBytes). */
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

/**
 * Reduz a foto para no máximo 1280px no maior lado e converte para JPEG.
 * A API roda na AWS Lambda, que aceita no máximo ~6 MB por requisição, e guarda a foto
 * no banco: mandar a foto original do celular (3–8 MB) não funcionaria.
 */
export async function compressImage(file: File): Promise<File> {
  let bitmap: ImageBitmap;
  try {
    // 'from-image' respeita a rotação EXIF (foto de celular em pé).
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error('Não foi possível ler a imagem. Escolha uma foto JPEG, PNG ou WebP.');
  }

  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  // Fundo branco: PNG com transparência viraria preto no JPEG.
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY));
  if (!blob) throw new Error('Não foi possível preparar a foto. Tente outra imagem.');
  if (blob.size > MAX_PHOTO_BYTES) throw new Error('A foto ficou grande demais. Tente outra imagem.');

  const name = file.name.replace(/\.[^.]+$/, '') + '.jpg';
  return new File([blob], name, { type: 'image/jpeg' });
}
