import { getOcrPaths } from './assets';
import { prepareImage } from './prepare-image';

/**
 * Reads the text of a nutrition label entirely in the browser. Tesseract is loaded on demand and runs from
 * files served by the application itself; the image is never sent anywhere.
 */
export async function recognizeLabel(
    image: Blob,
    onProgress?: (ratio: number) => void,
): Promise<string> {
    const { createWorker, PSM } = await import('tesseract.js');
    const worker = await createWorker(['fra', 'eng'], 1, {
        ...getOcrPaths(),
        workerBlobURL: false,
        logger: (message) => {
            if (message.status === 'recognizing text') {
                onProgress?.(message.progress);
            }
        },
    });

    try {
        await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
        const { data } = await worker.recognize(await prepareImage(image));

        return data.text;
    } finally {
        await worker.terminate();
    }
}
