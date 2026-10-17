import { describe, expect, it } from 'vite-plus/test';
import { disposeEngine, OcrError, readLabel } from './client';

function silentWorker() {
    return {
        postMessage() {},
        addEventListener() {},
        removeEventListener() {},
        terminate() {},
    } as unknown as Worker;
}

describe('readLabel', () => {
    it('rejects a pending reading when the worker is disposed instead of hanging', async () => {
        const pending = readLabel(new Blob(['x']), {
            keepAlive: true,
            createWorker: silentWorker,
        });

        disposeEngine();

        await expect(pending).rejects.toMatchObject({
            code: 'cancelled',
        });
        await expect(pending).rejects.toBeInstanceOf(OcrError);
    });
});
