# Matereoil – Magazzino silos olio (PWA)

Angular 22 + Firebase (Auth, Firestore, Hosting). Installabile su Android e iOS dalla schermata Home.

## Funzioni
- **Anagrafica silos**: nome, capienza, giacenza (olio presente), note.
- **Scarico**: silo, cliente, litri, prezzo €/L (totale calcolato), documento *fattura / scontrino / niente*, numero documento, data, note. Scala la giacenza.
- **Carico**: aggiunge olio a un silo.
- **Movimenti**: storico con filtri, totali per tipo di documento, annullamento ed esportazione CSV (Excel).
- Funziona **anche offline**: sincronizza i dati appena torna la rete.

## Configurazione (una sola volta)
1. Su https://console.firebase.google.com crea un progetto.
2. **Authentication** → Sign-in method → abilita *Email/Password*. Poi in *Users* aggiungi gli utenti.
3. **Firestore Database** → crea il database (regione `eur3` o `europe-west`).
4. In Firestore crea la collezione **`utenti`** con il primo amministratore: **ID documento = email in minuscolo**,
   campi `nome` (stringa), **`ruolo` = `admin`** (stringa), `attivo` = `true` (booleano).
   Gli altri utenti si gestiscono poi dall'app, pagina **Utenti** (visibile solo agli amministratori).
   Chi non è in questa lista, o è disattivato, può fare login ma non vede né scrive dati.
   Dal browser non si possono cancellare gli account di accesso: per eliminarli usa Authentication → Users nella console.
5. Impostazioni progetto → *Le tue app* → aggiungi un'**App web** e copia la configurazione in `src/environments/firebase.config.ts`.
6. Metti l'ID del progetto in `.firebaserc`.

## Comandi
```bash
npm start                 # sviluppo su http://localhost:4200
npm test                  # test
npm run build             # build di produzione in dist/matereoil/browser
firebase login            # una volta
firebase deploy           # pubblica hosting + regole Firestore
```

## Brand
- **Colori**: variabili all'inizio di `src/styles.css` (+ `theme_color` in `public/manifest.webmanifest` e `theme-color` in `src/index.html`).
- **Logo**: `public/brand/logo.svg` (sostituibile anche con un PNG, aggiornando il percorso).
- **Icone app**: `public/icons/icon-*.png` (72–512 px).
