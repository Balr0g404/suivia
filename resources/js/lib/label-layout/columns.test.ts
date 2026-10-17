import { describe, expect, it } from 'vite-plus/test';
import { chooseColumn, columnBasis } from './columns';

describe('columnBasis', () => {
    it.each([
        ['pour 100 g', { kind: '100', unit: 'g', size: null }],
        ['Pour 100ml', { kind: '100', unit: 'ml', size: null }],
        ['Per 100g', { kind: '100', unit: 'g', size: null }],
        ['pr 100g', { kind: '100', unit: 'g', size: null }],
        ['Pour 100 g de poudre', { kind: '100', unit: 'g', size: null }],
        ['Par portion (30 g)', { kind: 'portion', unit: 'g', size: 30 }],
        ['pour 20 g (1 portion*)', { kind: 'portion', unit: 'g', size: 20 }],
        ['Per portie (5 ml) (%*)', { kind: 'portion', unit: 'ml', size: 5 }],
        ['Pour 45g (%**)', { kind: 'portion', unit: 'g', size: 45 }],
        ['pour 330 ml', { kind: 'portion', unit: 'ml', size: 330 }],
        ['Par portion de 210 ml', { kind: 'portion', unit: 'ml', size: 210 }],
        [
            'pour 100 ml de lait + poudre',
            { kind: 'prepared', unit: null, size: null },
        ],
        [
            'préparé avec 200 ml de lait',
            { kind: 'prepared', unit: null, size: null },
        ],
        ['zubereitet', { kind: 'prepared', unit: null, size: null }],
        ['% AR', { kind: 'percent', unit: null, size: null }],
        ['en % des AR**', { kind: 'percent', unit: null, size: null }],
        ['Valeurs nutritionnelles', { kind: 'other', unit: null, size: null }],
    ])('%s', (text, expected) => {
        expect(columnBasis(text)).toEqual(expected);
    });
});

const column = (
    kind: 'prepared' | '100' | 'portion' | 'percent' | 'other',
    unit: 'g' | 'ml' | null = 'g',
    size: number | null = null,
) => ({
    basis: { kind, unit, size },
});

describe('chooseColumn', () => {
    it('prefers per 100 g, then per 100 ml', () => {
        expect(
            chooseColumn([column('portion', 'g', 30), column('100', 'g')]),
        ).toMatchObject({ index: 1, ambiguous: false });
        expect(
            chooseColumn([column('100', 'ml'), column('100', 'g')]),
        ).toMatchObject({ index: 1 });
        expect(
            chooseColumn([column('portion', 'ml', 5), column('100', 'ml')]),
        ).toMatchObject({ index: 1 });
    });

    it('never picks a prepared column when another exists', () => {
        expect(
            chooseColumn([
                column('prepared', 'ml'),
                column('100', 'g'),
                column('portion', 'g', 45),
            ]),
        ).toMatchObject({ index: 1 });
        expect(
            chooseColumn([
                column('prepared', 'ml'),
                column('portion', 'g', 30),
            ]),
        ).toMatchObject({ index: 1 });
    });

    it('flags several equivalent per-100 columns and takes the first', () => {
        expect(chooseColumn([column('100', 'g'), column('100', 'g')])).toEqual({
            index: 0,
            ambiguous: true,
        });
    });

    it('falls back on a portion column only when its size is known', () => {
        expect(chooseColumn([column('portion', 'g', 20)])).toMatchObject({
            index: 0,
        });
        expect(chooseColumn([column('portion', 'g', null)])).toBeNull();
    });

    it('takes the only column when nothing says otherwise', () => {
        expect(chooseColumn([column('other', null)])).toMatchObject({
            index: 0,
            ambiguous: false,
        });
    });

    it('ignores percentage columns', () => {
        expect(chooseColumn([column('percent', null)])).toBeNull();
    });
});
