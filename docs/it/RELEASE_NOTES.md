# Visual Finisher for ComfyUI v3.21 · Note di rilascio

<table><tr><td valign="top"><details><summary><strong>🌐 Language</strong> · Lingua principale · Italiano</summary><p><a href="../../RELEASE_NOTES.md">English</a> · <a href="../../RELEASE_NOTES_KO.md">한국어</a> · <a href="../ja/RELEASE_NOTES.md">日本語</a> · <a href="../zh/RELEASE_NOTES.md">简体中文</a><br><a href="../zh-TW/RELEASE_NOTES.md">繁體中文</a> · <a href="../fr/RELEASE_NOTES.md">Français</a> · <a href="../es/RELEASE_NOTES.md">Español</a> · <a href="../ru/RELEASE_NOTES.md">Русский</a><br><a href="../pt-BR/RELEASE_NOTES.md">Português (Brasil)</a> · <a href="../tr/RELEASE_NOTES.md">Türkçe</a> · <a href="RELEASE_NOTES.md"><strong>Italiano</strong></a></p></details></td><td valign="top"><a href="../uk/RELEASE_NOTES.md">Українська</a></td></tr></table>

[Guida per l’utente](README.md) · [Scarica · GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) · [SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json)

Prima pubblicazione 2026-12-03 · Revisione 2026-12-16 (KST)

> **v3.21 · Patch 1** — «Salva con nome» ora mantiene l’estensione originale anche quando rinomini una copia. Se hai salvato un PNG come `02`, premi F2 in Windows e rinominalo `02.png`.

Scegli un’immagine salvata, applica le correzioni necessarie e confronta il risultato con l’originale. Il nuovo pannello riunisce prompt, generazione e post-elaborazione accanto all’anteprima.

https://github.com/user-attachments/assets/6a81684e-4b92-4b56-abfb-cb94591ccc99

**[Scarica il video in alta qualità](https://github.com/flynbird-cyber/Visual-Finisher/releases/download/v3.21/099-1-80-BGM-NICE.mp4)** · MP4 · 1:20 · 38,6 MB

Il video e le schermate mostrano la versione di sviluppo **v3.15.11**, precedente ai test finali e al debug. Tutte le funzioni presentate e la loro implementazione sono identiche a quelle della versione **v3.21**.

![Visual Finisher · Galleria](../images/01_hero.webp)

*Le impostazioni variano da una schermata all’altra. Dopo l’installazione, il pannello mostra v3.21.*

## Novità della v3.21

### Ripristina immagini · Galleria

Apri in ComfyUI una galleria con un massimo di **20.000 immagini salvate**. Scegli un’immagine da ingrandire o ritoccare conservando l’originale. Questa estensione gratuita e open source legge PNG, JPEG e WebP senza caricare un checkpoint o installare un’estensione aggiuntiva per la galleria.

Apri un flusso con un nodo **Save Image** o **Preview Image**. Fai clic su **Visual Finisher** nella barra degli strumenti e scegli l’uscita. Verifica <strong>Cartella di origine</strong>, imposta <strong>Immagini da ripristinare</strong> su un valore da 1 a 3 per la prima prova e fai clic su <strong>Ripristina immagini</strong>. La galleria parte da `ComfyUI/output` e mostra fino a 20 file per pagina, a partire da quelli modificati più di recente.

Ogni esecuzione crea una sottocartella nella cartella dei risultati selezionata. Per conservare i confronti dopo il riavvio, salva originali e risultati fuori dalla cartella temporanea e attiva <strong>Ripristina cronologia al riavvio</strong>. Il nodo di uscita controlla la generazione normale.

### ✦ Avvia post-elaborazione

<strong>Hires automatico</strong> aggiunge Hires fix con la scala corrente per una sola esecuzione, anche se la casella è deselezionata. <strong>Personalizzato</strong> segue esattamente le fasi selezionate. Entrambi conservano le impostazioni. Usa <strong>Annulla post-elaborazione</strong> per interrompere il lavoro se ComfyUI lo consente.

Ogni ingrandimento parte dal file selezionato. Con un fattore di 2× si passa da **1360 × 768 → 2720 × 1536 → 5440 × 3072**. Per confrontare i risultati seleziona di nuovo l’originale. La stima della memoria dipende dalla dimensione del lotto e dalla memoria video disponibile. Se necessario riduci le dimensioni, la scala o la dimensione del lotto.

![Annulla post-elaborazione · Anteprima ADetailer](../images/05_postprocess_progress.webp)

### Campionatore · Pianificatore

Il campionatore e il pianificatore si applicano sia alla generazione di base sia a Hires fix, anche quando Hires fix è disattivato. Regola separatamente gli otto nodi di dettaglio nell’area di lavoro. I valori iniziali per tutti sono Euler a (euler_ancestral) e Karras (karras).

Lo ZIP contiene un flusso Advanced. I modelli si ottengono separatamente. FreeU V2 per la generazione di base ed entrambi i controlli disponibili di Dynamic Prompts sono inizialmente attivi. Hires fix, Refiner e FreeU V2 per la post-elaborazione sono disattivati.

| Impostazione | Valore predefinito |
| --- | --- |
| Risoluzione | 1360 × 768 (85:48) |
| Passi / CFG | 47 / 7 |
| Seme casuale | Attivato |
| Numero di lotti / Dimensione lotto | 1 / 1 |
| Campionatore / Pianificatore | Euler a (`euler_ancestral`) / Karras (`karras`) |
| Hires fix | Disattivato · Scala 2× · Passi alta risoluzione 10 · Riduzione rumore 0.10 |
| ADetailer | 1–4 Attivato · 5–8 Disattivato · Dimensione guida 1024 / Dimensione massima 1024 |

### Modifica prompt · File di stili

Modifica i prompt positivo e negativo uno accanto all’altro. Nel flusso Advanced modificare un prompt standard nell’area di lavoro disattiva il testo dinamico solo per quel lato. I sei esempi si aggiornano separatamente dai file personali. Se annulli la scelta di un file, l’editor rimane aperto.

Supercar 00 - Originale · Supercar 01 - Rendering 3D · Supercar 02 - Acquerello · Supercar 03 - Pittura a olio · Supercar 04 - Anime · Supercar 05 - Cyberpunk

### Rifinitore · Anteprima in diretta

Gli otto slot di correzione vengono eseguiti in ordine. Con tutti i modelli installati, gli slot 1–4 sono attivi e gli slot 5–8 sono disattivati con prompt vuoti. Il contatore indica gli slot attivi. Controlla la maschera e l’immagine per verificare il rilevamento.

L’anteprima viene azzerata tra uno slot e l’altro. Se sono attivi più slot e non si può identificare la provenienza di un fotogramma, l’elaborazione continua con un avviso. Il lato lungo dell’anteprima può raggiungere 4096 px indipendentemente dalle dimensioni dell’immagine salvata.

Su un percorso compatibile usa <strong>Spunta per collegare</strong> per collegare una funzione. Il pannello elenca i componenti mancanti e le alternative installate. Le esclusioni automatiche vengono rimosse quando le dipendenze sono disponibili. Quelle manuali rimangono. Nell’area di lavoro **Ctrl+Z** annulla il collegamento e **Ctrl+Y** lo ripristina.

### Guida utente · Memo · Language

Puoi spostare e ridimensionare <strong>Guida utente</strong>, **Memo** e le notifiche. Gli arresti normali compaiono nella riga di stato. Le ripetizioni dello stesso errore vengono raggruppate. Il globo bianco e **Language** restano visibili in tutte le lingue.

Il primo selettore sincronizza 11 lingue con ComfyUI. L’ucraino cambia solo la lingua del pannello. Scegliendo una lingua principale riprende la sincronizzazione. Il browser ricorda la scelta. Le traduzioni mancanti appaiono in inglese.

### Impostazioni generazione · ComfyUI

<strong>■ Ferma esecuzione corrente</strong> interrompe un’esecuzione. <strong>■ Ferma intero lotto</strong> interrompe anche le esecuzioni rimanenti del lotto. I conteggi distinguono esecuzioni completate, annullate, non riuscite e non ancora inviate, anche se un’esecuzione termina durante l’annullamento.

La modalità casuale sceglie un nuovo seme al primo avvio e quando viene riattivata. Quando rielabori un PNG, puoi riutilizzare il testo corrispondente di Dynamic Prompts anche in presenza di un indicatore `NaN`. Il file originale rimane intatto. Prima dell’invio vengono verificati i modelli attivi e i percorsi di uscita.

In Nodes 2.0 il ritorno alla griglia cancella la selezione. Apri l’immagine e attendi che venga caricata prima di usare **Original** o <strong>Elabora immagine selezionata</strong>. Visual Finisher verifica di nuovo l’immagine selezionata prima dell’invio.

## Installazione · Aggiornamento

Salva i flussi di lavoro e i risultati temporanei che vuoi conservare. Chiudi ComfyUI. Scarica `Visual_Finisher_v3.21_Patch1.zip` da [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) ed estrai l’intera cartella `Visual-Finisher` in `ComfyUI/custom_nodes`. Controlla che il file indicato qui sotto sia al suo posto, riavvia ComfyUI e premi **Ctrl+F5** nel browser.

`ComfyUI/custom_nodes/Visual-Finisher/__init__.py`

Crea una copia degli esempi modificati e chiudi ComfyUI. Sostituisci i file corrispondenti nella stessa cartella, inclusa `i18n`. Mantieni una sola installazione. Sposta la vecchia cartella `ComfyUI-Restore-Studio` fuori da `ComfyUI/custom_nodes`. Riavvia, premi **Ctrl+F5** e apri una copia nuova di [SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json) in un’altra scheda per vedere le nuove impostazioni. Prova i vecchi flussi su una copia.

In una copia di un vecchio flusso compatibile usa <strong>Configura otto slot</strong> o <strong>Aggiungi 5–8</strong>. Per cambiare solo la dimensione di riferimento modificala in ogni slot e fai clic su <strong>Applica</strong>. <strong>Predefiniti</strong> ripristina anche gli altri campi. La conversione dei vecchi nodi dipende da ComfyUI.

---

Guida tecnica · [English](../reference/guide-en.md) · [한국어](../reference/guide-ko.md) · [Cronologia dello sviluppo (EN / 한국어)](../reference/history.md)

[Guida per l’utente](README.md) · [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases)
