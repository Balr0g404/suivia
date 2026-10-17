import models from '../../../../scripts/ocr-models.json';
import { dependencies } from '../../../../package.json';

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

/** URLs of the self-hosted PaddleOCR models and of the onnxruntime-web files (versioned, cached for good). */
export function getOcrModelUrls(): {
    det: string;
    rec: string;
    dict: string;
    ortBase: string;
} {
    const url = (name: string) =>
        `/ocr/models/${models.directory}/${models.files.find((file) => file.name === name)!.file}`;
    const version = String(dependencies['onnxruntime-web']).replace(
        /^[^\d]*/,
        '',
    );

    return {
        det: url('det'),
        rec: url('rec'),
        dict: url('dict'),
        ortBase: `/ocr/ort-${version}/`,
    };
}
