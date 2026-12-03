# Le mie password

Il quaderno digitale delle password, pensato per chi ha poca dimestichezza con la tecnologia:
semplice come carta e penna, ma chiuso a chiave, con ricerca, stampa e copia di sicurezza.

**Indirizzo dell'app:** https://chimerafls.github.io/le-mie-password/
<!-- Sostituisci NOME-UTENTE con il tuo nome utente GitHub. -->

## Cosa fa

- Cerca un servizio (anche con un errore di battitura) e mostra nome utente e password.
- Mostra la password a caselle grandi e colorate (maiuscole, minuscole, numeri, simboli),
  divise in gruppi di 4 per non sbagliare a ricopiarle.
- Copia password e nome utente con un tocco.
- Salva anche singoli codici e PIN (bancomat, PC, SIM, allarme).
- Crea password nuove: con parole facili oppure casuali.
- Stampa il quaderno di carta e segnala le voci da ristampare.
- Fa la copia di sicurezza in un file e la ripristina su un altro dispositivo.
- Funziona anche senza Internet, su computer, telefoni e tablet. Modalità giorno/notte automatica.

## Dove finiscono le password

Da nessuna parte, tranne il dispositivo di chi le usa. Questo sito contiene solo il programma:
**non c'è un server, non c'è un account, nessun dato viene inviato in rete**
(una regola di sicurezza del browser, la Content-Security-Policy, impedisce all'app di inviare dati).

Il quaderno è salvato cifrato nel formato standard **KeePass KDBX 4**
(AES-256, chiave derivata con Argon2id). La copia di sicurezza è lo stesso file cifrato
e si apre anche con programmi gratuiti e open source:
KeePassXC (computer), KeePassDX (Android), KeePassium (iPhone e iPad).

Se si dimentica la password principale **nessuno può recuperare il quaderno**:
per questo l'app propone di stampare un foglio di emergenza.

## Il quaderno stampato

- **L'app crea da sola il PDF** con il pulsante «SCARICA IL PDF»: non serve la finestra di stampa
  del browser e il risultato è uguale su computer, telefono e tablet. Sul computer il PDF va nella
  cartella Download; sul telefono si apre «Condividi», da cui si può stampare o salvare
  Con Firefox per Android, che non sa scaricare i file creati dalla pagina, il PDF si apre invece
  in una nuova scheda: da lì si salva con il pulsante di download (con il nome giusto) o si stampa.
  Se il PDF non arriva, il pulsante «APRI IL PDF» lo mostra nel browser, da cui si può stampare.
  Il PDF si crea anche senza Internet.
- **Nome del file PDF:** `Il mio quaderno delle password - AAAA-MM-GG.pdf`, con la data della stampa
  (anno-mese-giorno, così i file si mettono in ordine da soli nella cartella).
  Stampando una sola voce il nome contiene anche il servizio, per esempio
  `Il mio quaderno delle password - Poste Italiane - 2026-12-03.pdf`.
  Il foglio di emergenza si chiama `Foglio di emergenza - Le mie password - AAAA-MM-GG.pdf`.
- **Ogni foglio** ha in alto «Stampato il … alle …» e «RISERVATO», in basso «pag. X di Y»,
  per rimettere in ordine i fogli e sapere quale stampa è la più recente.
- **Solo il primo foglio** ha la legenda «Come leggere le password».
- **Le password** sono a caselle in gruppi di 4 (numerati se la password è lunga), leggibili anche
  in bianco e nero: maiuscola con riquadro spesso e sottolineata, numero su fondo grigio,
  simbolo con riquadro tratteggiato; sotto i caratteri che si confondono c'è scritto cosa sono.
- **I PIN** non vengono stampati, a meno di sceglierlo al momento della stampa.
- **Le voci nuove o modificate** dopo l'ultima stampa sono segnate «Da stampare»
  (si può spegnere nelle impostazioni). La stampa si considera fatta solo dopo aver risposto
  «Sì» alla domanda «Hai stampato il PDF? I fogli sono usciti bene?».
  Se nel frattempo il quaderno si chiude (per esempio tornando indietro dalla scheda del PDF),
  la domanda ricompare dopo aver scritto la password principale, fino a 24 ore dopo.
  Per ricordarsene, il browser conserva solo i codici interni delle voci, nessun nome né password.
- **Dopo la stampa il PDF va cancellato:** non ha una chiave, chiunque lo trovi può leggerlo.
  L'app lo ricorda ogni volta.
- **Caratteri che l'app non sa stampare** (per esempio le emoji nelle note) diventano «?»; in una
  password, sotto la casella c'è anche il codice del carattere, così non si perde nulla.
- **Le misure della stampa sono fisse** (testo 12 pt, caselle 16 pt): non cambiano con la
  dimensione del testo scelta nell'app (Normale o Grande).

Il foglio stampato è una copia di emergenza in chiaro: va custodito come i contanti
e non sostituisce la copia di sicurezza digitale.

## Installazione

| Dispositivo | Come |
| --- | --- |
| iPhone e iPad | Apri l'indirizzo con Safari → Condividi → Aggiungi alla schermata Home |
| Android | Apri l'indirizzo con Chrome → menu ⋮ → Aggiungi a schermata Home → Installa |
| Computer | Apri l'indirizzo con Edge o Chrome → Installa app |

## Aggiornare l'app

1. Caricati i nuovi file aggiornati, alla successiva apertura l'app mostra «È disponibile un aggiornamento»: basta toccare AGGIORNA.
I quaderni salvati sui dispositivi non vengono toccati dagli aggiornamenti.
Chi modifica il codice deve cambiare il numero `VERSION` in `sw.js`, altrimenti i dispositivi
continuano a usare la versione precedente.

## Componenti esterni

| Componente | A cosa serve | Licenza |
| --- | --- | --- |
| [hash-wasm](https://github.com/Daninet/hash-wasm) 4.13.0 (solo il modulo Argon2) | Calcolo veloce della chiave con Argon2 | MIT |
| [Atkinson Hyperlegible Next e Mono](https://www.brailleinstitute.org/freefont/) | Caratteri che distinguono bene 0/O, 1/l/I, 5/S (anche dentro il PDF, in `js/pdf-fonts.js`) | SIL Open Font License 1.1 |
| [jsPDF](https://github.com/parallax/jsPDF) 4.2.1 | Creazione del PDF da stampare (si carica solo quando serve) | MIT (le parti incluse, come pako, hanno la licenza indicata dentro il file) |

I testi delle licenze sono nella cartella `licenses`. Tutti i file sono inclusi nell'app:
nulla viene scaricato da altri siti.

## Licenza

Distribuito con licenza MIT: vedi il file `LICENSE`.
