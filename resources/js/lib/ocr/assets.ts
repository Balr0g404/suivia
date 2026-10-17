// Self-hosted Tesseract files, copied to public/ocr by scripts/copy-ocr-assets.mjs.
export function getOcrPaths(): {
    workerPath: string;
    corePath: string;
    langPath: string;
} {
    return {
        workerPath: '/ocr/worker.min.js',
        corePath: '/ocr',
        langPath: '/ocr',
    };
}
