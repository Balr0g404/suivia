/** A rectangle in pixels of the original photo (after EXIF orientation), x1/y1 exclusive. */
export type Box = { x0: number; y0: number; x1: number; y1: number };

export type Size = { width: number; height: number };

/** One line of text found on the photo. */
export type OcrItem = { text: string; box: Box; confidence: number };

export type Stage = 'load' | 'detect' | 'recognize';

export type ModelUrls = {
    det: string;
    rec: string;
    dict: string;
    ortBase: string;
};

export type WorkerRequest =
    | { type: 'read'; id: number; image: Blob; region?: Box; urls: ModelUrls }
    | { type: 'cancel'; id: number };

export type WorkerResponse =
    | { type: 'progress'; id: number; stage: Stage; ratio: number }
    | { type: 'done'; id: number; items: OcrItem[]; size: Size }
    | {
          type: 'error';
          id: number;
          code: 'wasm' | 'model' | 'cancelled' | 'other';
          message: string;
      };
