# Omino Chat

Due omini animati per le chat di **Antigravity IDE** su Windows:

- **Pico**, un robot azzurro che vive sopra la casella dei messaggi di Codex;
- **Clawd**, l'omino arancione già incluso in Claude Code, che con questo kit resta visibile anche durante la chat.

![Pico con paracadute, tuta alare, jetpack e portatile](docs/pico.png)

## Provare Pico senza installarlo

Scarica il repository e apri `Kit Windows/Anteprima.html` nel browser.

| Gesto | Cosa fa Pico |
| --- | --- |
| Clic, oppure scrivi nella casella | Tira fuori il portatile |
| Trascinalo in alto e lascialo | Scende con il paracadute |
| Lancialo veloce di lato, dall'alto | Plana con la tuta alare |
| Spostalo lontano lungo il bordo | Torna con il jetpack |
| Passaci sopra con il mouse | Ti saluta |
| Freccia su, quando è selezionato | Si lancia con il paracadute |
| Nessuna attività per un minuto | Si addormenta |

Puoi anche riprenderlo al volo.

## Installazione

Servono Windows, Antigravity IDE e le estensioni Codex e Claude Code, aperte almeno una volta.

1. Scarica il repository e, se è uno ZIP, scegli **Estrai tutto**.
2. Fai doppio clic su `Installa i due omini.cmd`. Per installarne uno solo usa `Installa.cmd` nella sua cartella.
3. In Antigravity salva il lavoro, premi **F1** e scegli **Developer: Reload Window**.

Per toglierli, avvia `Rimuovi.cmd` nella cartella di ciascun kit e ricarica la finestra.

**Se spariscono**, di solito è perché Codex o Claude Code si è aggiornato: ripeti l'installazione.

## Cosa modifica

I kit cambiano i file delle estensioni installate nel tuo profilo Windows. Prima salvano una copia degli originali in `%LOCALAPPDATA%\OminoCodex\backup` e `%LOCALAPPDATA%\OminoClaude\backup`. Se non riconoscono la versione installata, si fermano senza cambiare nulla.

- **Pico** aggiunge uno script alla pagina del pannello di Codex. Non legge i messaggi e non usa la rete.
- **Clawd** cambia due condizioni in `index.js` e una regola in due fogli di stile di Claude Code. Una delle due tiene attivo il trascinamento, che Anthropic può disattivare a distanza per alcuni account. Il disegno e le animazioni sono quelli originali dell'estensione e non sono contenuti in questo repository.

`node "Kit Windows/gestisci.cjs" verifica` mostra lo stato di Pico; lo stesso comando in `Kit Claude Code` mostra quello di Clawd.

## Come si muove Pico

Tutto è in `Kit Windows/omino.js`, senza dipendenze:

- posizione, velocità e inclinazione sono simulate a passi di 5 ms al massimo, quindi il movimento non dipende dalla frequenza dello schermo;
- dopo un lancio Pico conserva la velocità della mano;
- braccia, testa, ali e paracadute passano gradualmente da una posa all'altra;
- il disegno segue la risoluzione dello schermo, anche con lo zoom di Windows;
- da fermo rallenta, dopo due minuti di sonno smette di ridisegnarsi e con le animazioni di sistema ridotte resta immobile.

## Note

Progetto personale, non affiliato a OpenAI, Anthropic o Google. Codex, Claude Code e Antigravity appartengono ai rispettivi proprietari.
