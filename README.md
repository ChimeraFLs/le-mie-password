# Le mie password

Il quaderno digitale delle password, pensato per chi ha poca dimestichezza con la tecnologia:
semplice come carta e penna, ma chiuso a chiave, con ricerca, stampa e copia di sicurezza.

**Indirizzo dell'app:** https://NOME-UTENTE.github.io/le-mie-password/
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

## Installazione

| Dispositivo | Come |
| --- | --- |
| iPhone e iPad | Apri l'indirizzo con Safari → Condividi → Aggiungi alla schermata Home |
| Android | Apri l'indirizzo con Chrome → menu ⋮ → Aggiungi a schermata Home → Installa |
| Computer | Apri l'indirizzo con Edge o Chrome → Installa app |

## Aggiornare l'app

1. Carica i file della nuova versione sopra i vecchi (Add file → Upload files → Commit changes).
2. Alla successiva apertura l'app mostra «È disponibile un aggiornamento»: basta toccare AGGIORNA.

I quaderni salvati sui dispositivi non vengono toccati dagli aggiornamenti.
Chi modifica il codice deve cambiare il numero `VERSION` in `sw.js`, altrimenti i dispositivi
continuano a usare la versione precedente.

## Licenza

Distribuito con licenza MIT: vedi il file `LICENSE`.
