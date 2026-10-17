import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
    dateToIso,
    isoToDate,
    shiftIsoDay,
} from '../resources/js/lib/date-only.ts';

assert.equal(shiftIsoDay('2026-10-31', 1), '2026-11-01');
assert.equal(shiftIsoDay('2026-01-01', -1), '2025-12-31');
assert.equal(shiftIsoDay('2028-02-28', 1), '2028-02-29');
assert.equal(shiftIsoDay('2026-03-28', 1), '2026-03-29');
assert.equal(shiftIsoDay('2026-10-25', 1), '2026-10-26');
for (const TZ of ['Europe/Paris', 'Pacific/Honolulu', 'Pacific/Kiritimati']) {
    const result = spawnSync(
        process.execPath,
        [
            '--input-type=module',
            '-e',
            `
        import assert from 'node:assert/strict';
        import { dateToIso, isoToDate } from './resources/js/lib/date-only.ts';
        for (const iso of ['2000-01-01', '2026-03-29', '2026-10-25', '2028-02-29']) {
            assert.equal(dateToIso(isoToDate(iso)), iso);
            assert.equal(isoToDate(iso).getHours(), 12);
        }
    `,
        ],
        { env: { ...process.env, TZ }, encoding: 'utf8' },
    );
    assert.equal(result.status, 0, `${TZ}: ${result.stderr}`);
}
assert.equal(dateToIso(isoToDate('2026-10-18')), '2026-10-18');
console.log('Dates civiles : assertions réussies.');
