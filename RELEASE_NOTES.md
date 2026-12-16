# Visual Finisher for ComfyUI v3.21 · Release notes

<table><tr><td valign="top"><details><summary><strong>🌐 Language</strong> · Basic language · English</summary><p><a href="RELEASE_NOTES.md"><strong>English</strong></a> · <a href="RELEASE_NOTES_KO.md">한국어</a> · <a href="docs/ja/RELEASE_NOTES.md">日本語</a> · <a href="docs/zh/RELEASE_NOTES.md">简体中文</a><br><a href="docs/zh-TW/RELEASE_NOTES.md">繁體中文</a> · <a href="docs/fr/RELEASE_NOTES.md">Français</a> · <a href="docs/es/RELEASE_NOTES.md">Español</a> · <a href="docs/ru/RELEASE_NOTES.md">Русский</a><br><a href="docs/pt-BR/RELEASE_NOTES.md">Português (Brasil)</a> · <a href="docs/tr/RELEASE_NOTES.md">Türkçe</a> · <a href="docs/it/RELEASE_NOTES.md">Italiano</a></p></details></td><td valign="top"><a href="docs/uk/RELEASE_NOTES.md">Українська</a></td></tr></table>

[User guide](README.md) · [Download · GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) · [SDXL Advanced](workflows/Visual_Finisher_SDXL_Advanced.json)

First published 2026-12-03 · Revised 2026-12-16 (KST)

> **v3.21 · Patch 1** — Save as now keeps the original image extension when you rename a copy. If a PNG was previously saved as `02`, press F2 in Windows and rename it to `02.png`.

Pick a saved image, run only the corrections you need and compare the result with the original. The new panel brings prompts, generation and post-processing together beside the preview.

https://github.com/user-attachments/assets/6a81684e-4b92-4b56-abfb-cb94591ccc99

**[Download the high-quality video](https://github.com/flynbird-cyber/Visual-Finisher/releases/download/v3.21/099-1-80-BGM-NICE.mp4)** · MP4 · 1:20 · 38.6 MB

The video and screenshots show **v3.15.11**, the development build used before final testing and debugging. All the features shown and their implementation are identical to those in **v3.21**.

![Visual Finisher · Image Gallery](docs/images/01_hero.webp)

*The screenshots show different settings. The installed panel displays v3.21.*

## Changes in v3.21

### Restore Images · Image Gallery

Open a gallery of up to **20,000 saved images** in ComfyUI. Choose one picture to enlarge or refine while keeping the original. This free, open-source extension reads PNG, JPEG and WebP files without a checkpoint or an extra gallery extension.

Open a workflow with a **Save Image** or **Preview Image** node. Click **Visual Finisher** in the toolbar and choose the output. Check <strong>Source Folder Settings</strong>, set <strong>Images to Restore</strong> to 1–3 for a first test and click <strong>Restore Images</strong>. The gallery starts in `ComfyUI/output` and shows the most recently modified files first, up to 20 per page.

Each run creates a subfolder in the selected results folder. To keep comparisons across restarts, store both originals and results outside the temporary folder and enable <strong>Resume history after restart</strong>. The output node controls normal generation.

### ✦ Run Post-Processing

<strong>Auto Hires</strong> adds Hires fix at the current scale for one run, even when unchecked. <strong>Custom</strong> follows the checked stages exactly. Both preserve your switches. Use <strong>Cancel Post-Processing</strong> to stop that job when ComfyUI supports it.

Each enlargement starts from the selected file. At 2×, **1360 × 768 → 2720 × 1536 → 5440 × 3072**. Reselect the original for a fair comparison. Memory estimates depend on batch size and available VRAM. Reduce the dimensions, scale or batch size if needed.

![Cancel Post-Processing · ADetailer preview](docs/images/05_postprocess_progress.webp)

### Sampler · Scheduler

Sampler and Scheduler apply to both base generation and Hires fix, even when Hires fix is off. Adjust each of the eight detailers separately on the canvas. All ten start with Euler a (euler_ancestral) and Karras (karras).

The ZIP includes one Advanced workflow. Model files are separate. Base FreeU V2 and both available Dynamic Prompts switches start on. Hires fix, Refiner and post-processing FreeU V2 start off.

| Setting | Default |
| --- | --- |
| Resolution | 1360 × 768 (85:48) |
| Steps / CFG | 47 / 7 |
| Random Seed | On |
| Batch Count / Batch Size | 1 / 1 |
| Sampler / Scheduler | Euler a (`euler_ancestral`) / Karras (`karras`) |
| Hires fix | Off · Scale 2× · Hires Steps 10 · Denoise 0.10 |
| ADetailer | 1–4 On · 5–8 Off · guide size 1024 / max size 1024 |

### Edit Prompts · Style files

Edit positive and negative prompts side by side. Editing a standard prompt on the Advanced canvas turns off dynamic text only for that side. The six examples update separately from your personal files. Cancelling a file picker leaves the editor open.

Supercar 00 - Original · Supercar 01 - 3D Render · Supercar 02 - Watercolor · Supercar 03 - Oil Painting · Supercar 04 - Anime · Supercar 05 - Cyberpunk

### Detailer · Live Preview

The eight correction slots run in order. With all models installed, slots 1–4 start on and 5–8 start off with blank prompts. The counter measures enabled slots. Check the mask and the image to confirm a detection.

Live previews clear between slots. When several are active and a frame cannot be identified, processing continues with a notice. The longest preview edge can reach 4096 px independently of the saved image size.

On a compatible path, use <strong>Check to connect</strong> to connect a feature. The panel lists missing components and installed alternatives. Automatic bypasses clear when dependencies become available. Manual bypasses remain. **Ctrl+Z** undoes the connection on the canvas and **Ctrl+Y** restores it.

### User Manual · Memo · Language

<strong>User Manual</strong>, **Memo** and notices can be moved and resized. Normal stops appear in the status line. Repeated reports of the same error are grouped. The white globe and **Language** stay visible in every language.

The first selector syncs 11 languages with ComfyUI. Ukrainian changes only the panel. Selecting a basic language resumes synchronization. The browser remembers the choice. Missing text appears in English.

### Generation Settings · ComfyUI

<strong>■ Stop Current</strong> stops one execution. <strong>■ Stop Entire Batch</strong> also stops the remaining executions of that batch. Counts distinguish completed, cancelled, failed and unsubmitted runs, even when a run finishes while cancellation is pending.

Random mode now draws a fresh seed on the first run and when re-enabled. Repeated processing can reuse matching Dynamic Prompts text from a PNG even with a `NaN` marker. The source stays unchanged. Active models and output paths are checked before submission.

In Nodes 2.0, returning to the grid clears the last selection. Open the image and wait for it to load before using **Original** or <strong>Finish Selected Image</strong>. Visual Finisher verifies the target again before submission.

## Installation · Update

Save your workflows and any temporary results you want to keep. Close ComfyUI. Download `Visual_Finisher_v3.21_Patch1.zip` from [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) and extract the whole `Visual-Finisher` folder into `ComfyUI/custom_nodes`. Check that the following file is in place, then restart ComfyUI and press **Ctrl+F5** in the browser.

`ComfyUI/custom_nodes/Visual-Finisher/__init__.py`

Back up edited examples and close ComfyUI. Replace matching files in the same folder, including `i18n`. Keep just one installation. Move an old `ComfyUI-Restore-Studio` folder outside `ComfyUI/custom_nodes`. Restart, press **Ctrl+F5** and open a fresh copy of [SDXL Advanced](workflows/Visual_Finisher_SDXL_Advanced.json) in a new tab to see the new defaults. Test older workflows on a copy.

In a copy of an older compatible workflow, use <strong>Set up eight slots</strong> or <strong>Add 5–8</strong>. To change only guide size, edit it in each slot and click <strong>Apply</strong>. <strong>Defaults</strong> also resets other fields. Older node conversion depends on ComfyUI.

---

Technical guide · [English](docs/reference/guide-en.md) · [한국어](docs/reference/guide-ko.md) · [Development history (EN / 한국어)](docs/reference/history.md)

[User guide](README.md) · [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases)
