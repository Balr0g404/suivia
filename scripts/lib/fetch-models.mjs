import { createHash } from 'node:crypto';
import {
    existsSync,
    mkdirSync,
    readdirSync,
    readFileSync,
    renameSync,
    rmSync,
    writeFileSync,
} from 'node:fs';
import { join } from 'node:path';

const sha256 = (data) => createHash('sha256').update(data).digest('hex');

/**
 * Makes sure every model of the manifest is in `<outDir>/<directory>/` with the pinned SHA-256.
 * A valid file is kept as is; a missing or altered one is downloaded again; a download whose content
 * does not match is refused and never left on disk.
 */
export async function fetchModels(manifest, outDir) {
    const directory = join(outDir, manifest.directory);
    mkdirSync(directory, { recursive: true });

    for (const file of manifest.files) {
        const target = join(directory, file.file);

        if (
            existsSync(target) &&
            sha256(readFileSync(target)) === file.sha256
        ) {
            continue;
        }

        const response = await fetch(file.url, { redirect: 'follow' });
        if (!response.ok) {
            throw new Error(
                `Téléchargement de ${file.name} impossible (${response.status}) : ${file.url}`,
            );
        }

        const data = Buffer.from(await response.arrayBuffer());
        if (sha256(data) !== file.sha256) {
            throw new Error(
                `SHA-256 inattendu pour ${file.name} : ${sha256(data)} au lieu de ${file.sha256}`,
            );
        }

        const partial = `${target}.partial`;
        writeFileSync(partial, data);
        renameSync(partial, target);
    }

    for (const name of readdirSync(directory))
        if (name.endsWith('.partial'))
            rmSync(`${directory}/${name}`, { force: true });
}
