import { getOcrPaths } from './assets';
import { prepareImage } from './prepare-image';

/**
 * Reads the text of a nutrition label entirely in the browser, in two passes over the same prepared image
 * (single block, then single column): a phone photo is rarely read the same way twice, and the parser
 * keeps what the passes agree on. Tesseract is loaded on demand and runs from files served by the
 * application itself; the image is never sent anywhere.
 */
export async function recognizeLabel(
    image: Blob,
    onProgress?: (ratio: number) => void,
): Promise<string[]> {
    const { createWorker, PSM } = await import('tesseract.js');
    const modes = [PSM.SINGLE_BLOCK, PSM.SINGLE_COLUMN];
    let pass = 0;
    const worker = await createWorker(['fra', 'eng'], 1, {
        ...getOcrPaths(),
        workerBlobURL: false,
        logger: (message) => {
            if (message.status === 'recognizing text') {
                onProgress?.((pass + message.progress) / modes.length);
            }
        },
    });

    try {
        const prepared = await prepareImage(image);
        const texts: string[] = [];

        for (pass = 0; pass < modes.length; pass++) {
            await worker.setParameters({ tessedit_pageseg_mode: modes[pass] });
            texts.push((await worker.recognize(prepared)).data.text);
        }

        return texts;
    } finally {
        await worker.terminate();
    }
}
