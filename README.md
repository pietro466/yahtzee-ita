# Yahtzee ITA - PWA

Gioco Yahtzee completo con regole italiane, installabile come PWA.

## Struttura file
```
yahtzee-ita/
├── index.html
├── styles.css
├── main.js
├── Game.js
├── Player.js
├── Dice.js
├── ScoreCalculator.js
├── AIPlayer.js
├── manifest.json
├── service-worker.js
├── icons/
│   ├── icon-192.png  (da creare)
│   └── icon-512.png  (da creare)
└── README.md
```

## Test in locale
1. Apri terminale nella cartella del progetto
2. Avvia server: `python -m http.server 8000`
3. Apri browser: `http://localhost:8000`

## Deploy su GitHub Pages
1. Crea repository GitHub
2. Carica tutti i file
3. Settings → Pages → Source: main branch
4. Attendi qualche minuto

## Installazione su iPhone
1. Apri Safari e vai all'URL GitHub Pages
2. Tocca icona Condividi (quadrato con freccia)
3. Seleziona "Aggiungi alla Home"
4. Conferma nome e tocca "Aggiungi"

## Note
- Crea le icone PNG 192x192 e 512x512 nella cartella icons/
- La PWA funziona offline dopo la prima visita
