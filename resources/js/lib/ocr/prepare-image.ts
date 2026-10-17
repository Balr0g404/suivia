const MAX_WIDTH = 1600;

/** Downscales the photo and turns it into a contrasted grayscale PNG, which Tesseract reads more reliably. */
export async function prepareImage(file: Blob): Promise<Blob> {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_WIDTH / bitmap.width);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);

    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (context === null) {
        return file;
    }

    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    const image = context.getImageData(0, 0, canvas.width, canvas.height);
    const { data } = image;
    for (let index = 0; index < data.length; index += 4) {
        const gray =
            0.299 * data[index] +
            0.587 * data[index + 1] +
            0.114 * data[index + 2];
        const contrasted = Math.max(0, Math.min(255, (gray - 128) * 1.4 + 128));
        data[index] = data[index + 1] = data[index + 2] = contrasted;
    }
    context.putImageData(image, 0, 0);

    return new Promise((resolve) =>
        canvas.toBlob((blob) => resolve(blob ?? file), 'image/png'),
    );
}
