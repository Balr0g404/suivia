import { describe, expect, it } from 'vite-plus/test';
import { keywordFor } from './keywords';

describe('keywordFor', () => {
    it.each([
        ['Matières grasses / Vetten / Fett / Fedt', 'fat'],
        [
            'Dont acides gras saturés / Waarvan verzadigde vetzuren',
            'saturated_fat',
        ],
        ['gesättigte Fettsäuren', 'saturated_fat'],
        ['heraf mættede fedtsyrer', 'saturated_fat'],
        ['varav mättat fett', 'saturated_fat'],
        ['lont acides gras saturés', 'saturated_fat'],
        ['Glucides / Koolhydraten / Kohlenhydrate', 'carbs'],
        ['Kulhydrat', 'carbs'],
        ['Kolhydrat', 'carbs'],
        ['lucides', 'carbs'],
        ['Dont sucres', 'sugars'],
        ['ontsucres :', 'sugars'],
        ['davon Zucker', 'sugars'],
        ['waarvan suikers', 'sugars'],
        ['heraf sukkerarter', 'sugars'],
        ['varav sockerarter', 'sugars'],
        ['Fibres alimentaires', 'fiber'],
        ['Vezels', 'fiber'],
        ['Ballaststoffe', 'fiber'],
        ['Protéines / Eiwitten / Eiweiss / Protein', 'protein'],
        ['rotéines', 'protein'],
        ['Sel / Zout / Salz / Salt', 'salt'],
        ['Sel', 'salt'],
        ['Salz', 'salt'],
        ['Énergie / Brennwert / Energi', 'kcal'],
        ['nergie', 'kcal'],
        ['Valeur énergétique', 'kcal'],
    ])('%s → %s', (text, expected) => {
        expect(keywordFor(text)).toBe(expected);
    });

    it.each([
        'Ingrédients : lait et crème pasteurisés (Origine : France), protéines du lait, sel. Fabriqué dans un atelier',
        'dont oméga 3',
        'Calcium / Kalzium (AQR*/RI*/TR*/DI*)',
        'Vitamine D',
        'Magnésium',
        'Valeurs nutritionnelles',
        '',
    ])('%s → null', (text) => {
        expect(keywordFor(text)).toBeNull();
    });
});
