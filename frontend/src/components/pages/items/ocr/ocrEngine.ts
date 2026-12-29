import type { OcrResultItem, PaddleOCR } from '@paddleocr/paddleocr-js';
import { parseExpiryCandidates } from './expiryDateParser';
import type { ExpiryOcrResult } from './ocrTypes';

type OcrEngine = Awaited<ReturnType<typeof PaddleOCR.create>>;

let enginePromise: Promise<OcrEngine> | null = null;
const wasmPaths = import.meta.env.DEV
  ? 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/'
  : '/ocr-runtime/';

function getEngine(): Promise<OcrEngine> {
  if (!enginePromise) {
    const promise = import('@paddleocr/paddleocr-js').then(({ PaddleOCR }) =>
      PaddleOCR.create({
        textDetectionModelName: 'PP-OCRv5_mobile_det',
        textRecognitionModelName: 'PP-OCRv5_mobile_rec',
        worker: false,
        ortOptions: {
          backend: 'wasm',
          wasmPaths,
          numThreads: 2,
          simd: true,
        },
      }),
    );
    enginePromise = promise.catch((error) => {
      enginePromise = null;
      throw error;
    });
  }
  return enginePromise;
}

async function resizeImage(file: Blob) {
  const bitmap = await createImageBitmap(file);
  const maxSide = 1600;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('사진을 처리할 수 없습니다.');
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const resized = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', 0.9),
  );
  if (!resized) throw new Error('사진을 처리할 수 없습니다.');
  return resized;
}

function toOcrLines(items: OcrResultItem[]) {
  return items.map((item) => ({ text: item.text, score: item.score }));
}

export async function recognizeExpiry(file: Blob): Promise<ExpiryOcrResult> {
  const engine = await getEngine();
  const resized = await resizeImage(file);
  const [result] = await engine.predict(resized, { textRecScoreThresh: 0.35 });
  if (!result) throw new Error('문자를 찾지 못했습니다.');
  return parseExpiryCandidates(toOcrLines(result.items));
}
