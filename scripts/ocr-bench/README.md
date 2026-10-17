# Banc d'essai de lecture des tableaux nutritionnels

Rejoue le **vrai** pipeline de lecture (modules de `resources/js/lib/ocr` et `resources/js/lib/nutrition-label.ts`, empaquetés à la volée avec Rolldown) dans Chromium headless, sur les photos de référence, et compare le résultat aux valeurs imprimées.

```sh
node scripts/ocr-bench/run.mjs                       # les 12 photos, moteur par défaut
node scripts/ocr-bench/run.mjs --ids 01,03           # seulement certaines photos
node scripts/ocr-bench/run.mjs --engine tesseract    # moteur de référence (avant remplacement)
node scripts/ocr-bench/run.mjs --save-items resources/js/lib/fixtures/ocr   # enregistre les éléments OCR
node scripts/ocr-bench/run.mjs --json /tmp/out.json  # sortie détaillée
```

- **Photos** : `.ocr-bench/photos/NN.jpg` (dossier ignoré par Git, personnel et volumineux). Descriptions et valeurs justes : `resources/js/lib/fixtures/ocr/truth.json`.
- **Chromium** : cache Playwright (`~/.cache/ms-playwright/chromium-*`) ou variable `CHROME_PATH`.
- **Fichiers servis** : `public/ocr` (générés par `npm run ocr:assets` / `npm run ocr:models`).
- **Mesure** (voir le spec) : juste = égale à la vérité à 0,005 près (2 % relatif pour une valeur convertie depuis la portion) ; fausse = remplie et différente, signalée ou non, ou remplie là où la vérité est absente ; manquante = vide.

## Historique des mesures (12 photos, 83 valeurs)

| Date       | Pipeline                                                                           | Justes    | Fausses   | Manquantes | Temps moyen |
| ---------- | ---------------------------------------------------------------------------------- | --------- | --------- | ---------- | ----------- |
| 2026-10-18 | Tesseract + analyse de texte (état de départ)                                      | 15 (18 %) | 13 (16 %) | 57         | 4,4 s       |
| 2026-10-18 | PaddleOCR (détection 2560 px) + ancien analyseur de texte, rappel des nombres 94 % | 40 (48 %) | 14 (17 %) | 30         | 2,8 s       |
| 2026-10-18 | PaddleOCR + analyseur de mise en page (tâche 5)                                    | 65 (78 %) | 1 (1 %)   | 18         | 2,8 s       |
