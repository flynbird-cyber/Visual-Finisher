# Visual Finisher for ComfyUI v3.21

<table><tr><td valign="top"><details><summary><strong>🌐 Language</strong> · Lingua principale · Italiano</summary><p><a href="../../README.md">English</a> · <a href="../../README_KO.md">한국어</a> · <a href="../ja/README.md">日本語</a> · <a href="../zh/README.md">简体中文</a><br><a href="../zh-TW/README.md">繁體中文</a> · <a href="../fr/README.md">Français</a> · <a href="../es/README.md">Español</a> · <a href="../ru/README.md">Русский</a><br><a href="../pt-BR/README.md">Português (Brasil)</a> · <a href="../tr/README.md">Türkçe</a> · <a href="README.md"><strong>Italiano</strong></a></p></details></td><td valign="top"><a href="../uk/README.md">Українська</a></td></tr></table>

## Avviso · Prossima versione

Pubblicato il 1° gennaio 2027

| Voce | Dettagli |
| --- | --- |
| Avanzamento | Oltre il 90% delle funzionalità completato |
| Lavoro rimanente | Funzionalità aggiuntive per la praticità d’uso, test di base |
| Uscita prevista | Entro 5 giorni dal 1° gennaio 2027 |
| Condizioni d’uso | Gratuito e open source (AGPL-3.0) |
| Novità | [Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) di questo repository · Nuovi post del [profilo Reddit FOR_000](https://www.reddit.com/user/FOR_000/) |
| Suggerimenti | [GitHub Issues](https://github.com/flynbird-cyber/Visual-Finisher/issues) |

**Modifiche principali**

| Funzione | Dettagli |
| --- | --- |
| Modelli supportati | 9 modelli: SDXL (Illustrious e Pony inclusi), FLUX.1 Dev, FLUX.1 Schnell, Z-Image, Qwen-Image 2.1, Krea 2, MOSS-Image, Anima, SD 1.5 |
| Cambio di modello | Configurazione automatica del flusso di lavoro; prompt e impostazioni conservati per ogni modello |
| Gestione dei nodi | Collegamento e rimozione automatici dei nodi di ogni funzione |
| LoRA | Fino a 200 set salvati con le parole di attivazione |
| ADetailer | Fino a 200 slot |
| Ultimate SD Upscale | Pannello delle impostazioni dedicato |
| Galleria | Fino a 2.000.000 di immagini (attualmente 20.000) |
| Salvataggio delle immagini | 11 formati di file |
| Salvataggio delle impostazioni | Impostazioni attuali salvate come immagine e ripristinate con COPY |
| Riordino delle finestre | Finestre ridotte a icona e promemoria riordinati con un clic, con l’indicazione della posizione originale |
| Guida utente | Linee di collegamento dai titoli alle funzioni del pannello |
| Lingue | Aggiunti tedesco, hindi, polacco e indonesiano (16 lingue in totale) |

⭐ Le stelle a questo repository aiutano ad anticipare l’uscita.

*I dettagli possono cambiare prima dell’uscita.*

---

[Note di rilascio](RELEASE_NOTES.md) · [Scarica · GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) · [SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json)

Apri in ComfyUI una galleria con un massimo di **20.000 immagini salvate**. Scegli un’immagine da ingrandire o ritoccare conservando l’originale. Questa estensione gratuita e open source legge PNG, JPEG e WebP senza caricare un checkpoint o installare un’estensione aggiuntiva per la galleria.

https://github.com/user-attachments/assets/6a81684e-4b92-4b56-abfb-cb94591ccc99

**[Scarica il video in alta qualità](https://github.com/flynbird-cyber/Visual-Finisher/releases/download/v3.21/099-1-80-BGM-NICE.mp4)** · MP4 · 1:20 · 38,6 MB

Il video e le schermate mostrano la versione di sviluppo **v3.15.11**, precedente ai test finali e al debug. Tutte le funzioni presentate e la loro implementazione sono identiche a quelle della versione **v3.21**.

![Visual Finisher · Galleria](../images/01_hero.webp)

*Le impostazioni variano da una schermata all’altra. Dopo l’installazione, il pannello mostra v3.21.*

Prima pubblicazione 2026-12-03 · Revisione 2026-12-16 (KST)

## Installazione

Salva i flussi di lavoro e i risultati temporanei che vuoi conservare. Chiudi ComfyUI. Scarica `Visual_Finisher_v3.21_Patch1.zip` da [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) ed estrai l’intera cartella `Visual-Finisher` in `ComfyUI/custom_nodes`. Controlla che il file indicato qui sotto sia al suo posto, riavvia ComfyUI e premi **Ctrl+F5** nel browser.

`ComfyUI/custom_nodes/Visual-Finisher/__init__.py`

<details>
<summary>Installazione · Git</summary>

`ComfyUI/custom_nodes/`

```sh
git clone https://github.com/flynbird-cyber/Visual-Finisher.git
```

</details>

### Aggiornamento

Crea una copia degli esempi modificati e chiudi ComfyUI. Sostituisci i file corrispondenti nella stessa cartella, inclusa `i18n`. Mantieni una sola installazione. Sposta la vecchia cartella `ComfyUI-Restore-Studio` fuori da `ComfyUI/custom_nodes`. Riavvia, premi **Ctrl+F5** e apri una copia nuova di [SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json) in un’altra scheda per vedere le nuove impostazioni. Prova i vecchi flussi su una copia.

In una copia di un vecchio flusso compatibile usa <strong>Configura otto slot</strong> o <strong>Aggiungi 5–8</strong>. Per cambiare solo la dimensione di riferimento modificala in ogni slot e fai clic su <strong>Applica</strong>. <strong>Predefiniti</strong> ripristina anche gli altri campi. La conversione dei vecchi nodi dipende da ComfyUI.

Il [flusso di lavoro](../../workflows/legacy/Restore_Studio_SDXL-v2.05.json) archiviato nella cartella `workflows/legacy/` del repository è riservato a Restore Studio v2.05. Visual Finisher v3.21 non lo supporta.

## Ripristina immagini

Apri un flusso con un nodo **Save Image** o **Preview Image**. Fai clic su **Visual Finisher** nella barra degli strumenti e scegli l’uscita. Verifica <strong>Cartella di origine</strong>, imposta <strong>Immagini da ripristinare</strong> su un valore da 1 a 3 per la prima prova e fai clic su <strong>Ripristina immagini</strong>. La galleria parte da `ComfyUI/output` e mostra fino a 20 file per pagina, a partire da quelli modificati più di recente.

<details>
<summary>Ripristina immagini · Nodo di uscita · Elabora immagine selezionata (Versione precedente)</summary>

![Ripristina immagini](../images/02_gallery_restore.webp)

![ComfyUI · Nodo di uscita](../images/03_canvas_integration.webp)

![Elabora immagine selezionata](../images/04_selection_toolbox.webp)

[Versione precedente · MP4 (24 s · 1.2 MB)](https://raw.githubusercontent.com/flynbird-cyber/Visual-Finisher/main/docs/media/visual-finisher-demo.mp4)

</details>

## Avvio rapido

Apri il flusso Advanced incluso. In «Checkpoint» scegli un modello SDXL installato. Lascia Hires fix disattivato, scegli un esempio in «Stile» e fai clic su «Genera immagini». Trovi il risultato in «Ultimo lotto».

Il nuovo flusso Advanced si apre con «Supercar 00 - Originale». Scegli uno stile da 00 a 05. Per confrontare 04 e 02 prima del ritocco fotorealistico, disattiva temporaneamente ADetailer.

### ✦ Avvia post-elaborazione

Seleziona un’immagine. «Hires automatico» include Hires fix solo per questa esecuzione. «Personalizzato» applica le fasi selezionate. Confronta «Prima» e «Dopo» e usa «Salva con nome…» per salvare una copia. Puoi anche fare clic con il tasto destro sull’immagine e scegliere «Salva con nome…» dal menu.

Ogni ingrandimento parte dal file selezionato. Con un fattore di 2× si passa da **1360 × 768 → 2720 × 1536 → 5440 × 3072**. Per confrontare i risultati seleziona di nuovo l’originale. La stima della memoria dipende dalla dimensione del lotto e dalla memoria video disponibile. Se necessario riduci le dimensioni, la scala o la dimensione del lotto.

### Cartelle dei modelli

Scegli un checkpoint SDXL installato. Per tutte e quattro le correzioni predefinite installa **ComfyUI Impact Pack**, **Impact Subpack** e i quattro rilevatori elencati sotto. Installa i nodi opzionali con ComfyUI Manager o in `ComfyUI/custom_nodes`, poi riavvia e riapri il flusso. Fai clic su una riga bloccata per scoprire cosa manca.

| Impostazione | Modello | Cartella |
| --- | --- | --- |
| Checkpoint | `zavychromaxl_v100.safetensors` | `ComfyUI/models/checkpoints/` |
| 1 · Viso | `face_yolov8m.pt` | `ComfyUI/models/ultralytics/bbox/` |
| 2 · Mani | `hand_yolov8s.pt` | `ComfyUI/models/ultralytics/bbox/` |
| 3 · Persona intera | `person_yolov8m-seg.pt` | `ComfyUI/models/ultralytics/segm/` |
| 4 · Abbigliamento | `deepfashion2_yolov8s-seg.pt` | `ComfyUI/models/ultralytics/segm/` |
| Anteprima in diretta | `taesdxl_decoder.pth` | `ComfyUI/models/vae_approx/` |

Su un percorso compatibile usa <strong>Spunta per collegare</strong> per collegare una funzione. Il pannello elenca i componenti mancanti e le alternative installate. Le esclusioni automatiche vengono rimosse quando le dipendenze sono disponibili. Quelle manuali rimangono. Nell’area di lavoro **Ctrl+Z** annulla il collegamento e **Ctrl+Y** lo ripristina.

## Modifica prompt · Stile

A sinistra descrivi ciò che desideri, a destra ciò che vuoi evitare. Fai clic su «Applica» o premi Ctrl+Invio. Sull’area dei nodi, Ctrl+Z annulla l’ultima applicazione. Esc conserva la bozza, mentre «Annulla» scarta le modifiche.

Nel flusso avanzato, se scrivi o incolli del testo in un prompt standard sul canvas, i prompt dinamici si disattivano solo per il campo modificato, positivo o negativo. Genera un’immagine per vedere il risultato. Riattiva l’interruttore per usare di nuovo il testo dinamico conservato.

«＋ Aggiungi stile» aggiunge i due testi alla raccolta aperta. «File di stili» permette di cambiare raccolta. Per salvare la coppia separatamente, scegli «Cartella predefinita» o «Cartella utente».

Nell’editor **Ctrl+S** salva la coppia di prompt senza applicarla. Per un CSV di sola lettura importa una copia in formato JSON. Il cambio di raccolta lascia intatti i prompt nell’area di lavoro. Nella cartella fissa la conferma dell’eliminazione cancella l’intero file e tutte le sue voci.

| Cartella | Cartella predefinita | Cartella utente |
| --- | --- | --- |
| `ComfyUI/user/default/Visual-Finisher/styles/` | `Style001.json` | `UserStyle001.json` |
| `ComfyUI/user/default/Visual-Finisher/memos/` | `Memo001.txt` | `UserMemo001.txt` |

### Esempi

Supercar 00 - Originale · Supercar 01 - Rendering 3D · Supercar 02 - Acquerello · Supercar 03 - Pittura a olio · Supercar 04 - Anime · Supercar 05 - Cyberpunk

<details>
<summary>Modifica prompt · File di stili</summary>

![Modifica prompt](../images/09_prompts.webp)

![Stile](../images/10_styles.webp)

</details>

## Impostazioni generazione

Regola le dimensioni con «Larghezza» e «Altezza». «Numero di lotti» indica il numero di esecuzioni e «Dimensione lotto» le immagini per esecuzione. Per confrontare le impostazioni, disattiva «Seme casuale» e usa lo stesso seme. «■ Ferma esecuzione corrente» interrompe l’esecuzione in corso. «■ Ferma intero lotto» annulla anche il resto del lotto.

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

<details>
<summary>Campionatore · Pianificatore · Anteprima in diretta</summary>

![Campionatore](../images/12_sampler.webp)

![Pianificatore](../images/13_scheduler.webp)

![Anteprima in diretta · Generazione di base](../images/08_generation_console.webp)

</details>

## Post-elaborazione · Rifinitore

Hires fix ingrandisce l’immagine. Più alto è il valore di «Riduzione rumore», più l’immagine può cambiare. Attiva ADetailer, scegli un numero, controlla il modello di rilevamento e i testi, quindi fai clic su «Applica». Le correzioni seguono l’ordine numerico. Se compare un avviso sulla memoria, riduci la risoluzione o la dimensione del lotto.

I prompt vuoti ereditano le condizioni in ingresso. Una stella segnala modifiche in sospeso. Fai clic su <strong>Applica</strong> in ogni scheda modificata e salva il flusso. Per provare solo la correzione del viso, lascia attivo soltanto lo slot 1, disattiva Hires fix e Refiner, seleziona l’originale e fai clic su <strong>Personalizzato</strong>.

L’anteprima viene azzerata tra uno slot e l’altro. Se sono attivi più slot e non si può identificare la provenienza di un fotogramma, l’elaborazione continua con un avviso. Il lato lungo dell’anteprima può raggiungere 4096 px indipendentemente dalle dimensioni dell’immagine salvata.

![Annulla post-elaborazione · Anteprima ADetailer](../images/05_postprocess_progress.webp)

## Galleria · Archiviazione risultati

Per recuperare le immagini salvate usa «Scegli cartella di origine…» e poi «Ripristina immagini». Per quelle generate nell’area dei nodi usa «Carica immagini generate». «Ingrandisci» ingrandisce la vista e «Adatta alla finestra» mostra l’intera immagine. Usa «Scegli cartella risultati…» per conservare i risultati della post-elaborazione. I file temporanei possono sparire al riavvio.

Ogni esecuzione crea una sottocartella nella cartella dei risultati selezionata. Per conservare i confronti dopo il riavvio, salva originali e risultati fuori dalla cartella temporanea e attiva <strong>Ripristina cronologia al riavvio</strong>. Il nodo di uscita controlla la generazione normale.

Fai doppio clic per ingrandire, usa la rotella per lo zoom e trascina per spostarti. **1:1** mostra i pixel a grandezza reale. **Esc** torna al pannello. Fai clic con il tasto destro per copiare l’immagine o esaminarne i metadati. Prima di condividere un PNG controlla i prompt incorporati.

In Nodes 2.0 il ritorno alla griglia cancella la selezione. Apri l’immagine e attendi che venga caricata prima di usare **Original** o <strong>Elabora immagine selezionata</strong>. Visual Finisher verifica di nuovo l’immagine selezionata prima dell’invio.

<details>
<summary>Ingrandisci (Versione precedente)</summary>

![Ingrandisci](../images/07_view_larger.webp)

</details>

## Guida utente

Visual Finisher riunisce gli strumenti accanto all’anteprima per aiutarti a concentrarti sull’immagine. Puoi regolare le impostazioni e valutare il risultato senza passare da un nodo all’altro.

## Memo · Avviso

Fai clic su Memo a sinistra per annotare impostazioni, testi o idee. La bozza rimane in questo browser. Con «Salva file» accetta Memo001.txt o inserisci un altro nome. «Cartella utente» propone UserMemo001.txt. «Apri file» apre file di testo UTF-8.

Trascina la barra del titolo per spostare la finestra o l’angolo inferiore destro per ridimensionarla. Gli avvisi restano visibili finché non fai clic su ×. Per cambiare lingua cerca Language accanto al globo.

Un arresto normale viene indicato solo nella barra di stato. La finestra delle notifiche mostra il messaggio di errore originale di ComfyUI.

<details>
<summary>Memo</summary>

![Memo](../images/11_memo.webp)

</details>

### 🌐 Language

Il primo selettore sincronizza 11 lingue con ComfyUI. L’ucraino cambia solo la lingua del pannello. Scegliendo una lingua principale riprende la sincronizzazione. Il browser ricorda la scelta. Le traduzioni mancanti appaiono in inglese.

## Licenza e contatti

L’edizione standard è gratuita con licenza [GNU AGPL-3.0](../../LICENSE). La versione separata Enterprise & Research Edition è in fase di progettazione. L’obiettivo è gestire i dati di un massimo di **20 miliardi di immagini**. Contatta lo sviluppatore per licenze commerciali, distribuzione, consulenza tecnica o collaborazioni.

Copyright (C) 2026 Taesoo Hong · [u/FOR_000](https://www.reddit.com/user/FOR_000/) · [flynbird-cyber](https://github.com/flynbird-cyber) · <for999dev@gmail.com>

Altri progetti · [Restore · AUTOMATIC1111](https://github.com/flynbird-cyber/Restore)

---

Guida tecnica · [English](../reference/guide-en.md) · [한국어](../reference/guide-ko.md) · [Cronologia dello sviluppo (EN / 한국어)](../reference/history.md)

[Note di rilascio](RELEASE_NOTES.md) · [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases)
