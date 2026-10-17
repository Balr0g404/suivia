# Fixtures OCR réelles

- `NN.items.json` : sortie **réelle** du moteur de lecture (PaddleOCR, `resources/js/lib/ocr/engine`) sur chacune des 12 photos de référence : texte, boîte (pixels de la photo d'origine, 2268 × 4032) et confiance de chaque ligne. Rien n'est inventé ni retouché à la main.
- `truth.json` : valeurs justes relevées à la main sur les emballages (par 100 g ou 100 ml, telles qu'imprimées ; une valeur imprimée « < x » est absente) et description de chaque photo.
- Les photos elles-mêmes sont hors dépôt (`.ocr-bench/photos`, ignoré par Git).

Régénérer après un changement du moteur (nécessite les photos) :

```sh
node scripts/ocr-bench/run.mjs --engine paddle --save-items resources/js/lib/fixtures/ocr
```

Un changement de fixtures doit être commité avec la mesure du banc d'essai qui la justifie.
