# Visual Finisher for ComfyUI v3.21

<table><tr><td valign="top"><details><summary><strong>🌐 Language</strong> · Basic language · English</summary><p><a href="README.md"><strong>English</strong></a> · <a href="README_KO.md">한국어</a> · <a href="docs/ja/README.md">日本語</a> · <a href="docs/zh/README.md">简体中文</a><br><a href="docs/zh-TW/README.md">繁體中文</a> · <a href="docs/fr/README.md">Français</a> · <a href="docs/es/README.md">Español</a> · <a href="docs/ru/README.md">Русский</a><br><a href="docs/pt-BR/README.md">Português (Brasil)</a> · <a href="docs/tr/README.md">Türkçe</a> · <a href="docs/it/README.md">Italiano</a></p></details></td><td valign="top"><a href="docs/uk/README.md">Українська</a></td></tr></table>

## Notice · Upcoming Release

Posted: January 1, 2027

| Item | Details |
| --- | --- |
| Progress | More than 90% of all features implemented |
| Remaining work | Additional usability features, basic testing |
| Planned release | Within 5 days from January 1, 2027 |
| Terms of use | Free and open source (AGPL-3.0) |
| Updates | [Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) in this repository · New posts on the [FOR_000 Reddit profile](https://www.reddit.com/user/FOR_000/) |
| Feedback | [GitHub Issues](https://github.com/flynbird-cyber/Visual-Finisher/issues) |

**Main Changes**

| Feature | Details |
| --- | --- |
| Supported models | 9 models: SDXL (including Illustrious and Pony), FLUX.1 Dev, FLUX.1 Schnell, Z-Image, Qwen-Image 2.1, Krea 2, MOSS-Image, Anima, SD 1.5 |
| Model switching | Automatic workflow setup; prompts and settings kept for each model |
| Node management | Automatic connection and removal of nodes for each feature |
| LoRA | Up to 200 saved sets with trigger words |
| ADetailer | Up to 200 slots |
| Ultimate SD Upscale | Dedicated settings panel |
| Image gallery | Up to 2,000,000 images (currently 20,000) |
| Image export | 11 file formats |
| Settings backup | Current settings saved as an image and restored with COPY |
| Window arrangement | One-click arrangement of minimized windows and memos, with lines to their original positions |
| User manual | Guide lines from headings to the matching panel features |
| Languages | German, Hindi, Polish and Indonesian added (16 languages in total) |

⭐ Stars on this repository help bring the release forward.

*Details may change before release.*

---

[Release notes](RELEASE_NOTES.md) · [Download · GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) · [SDXL Advanced](workflows/Visual_Finisher_SDXL_Advanced.json)

Open a gallery of up to **20,000 saved images** in ComfyUI. Choose one picture to enlarge or refine while keeping the original. This free, open-source extension reads PNG, JPEG and WebP files without a checkpoint or an extra gallery extension.

https://github.com/user-attachments/assets/6a81684e-4b92-4b56-abfb-cb94591ccc99

**[Download the high-quality video](https://github.com/flynbird-cyber/Visual-Finisher/releases/download/v3.21/099-1-80-BGM-NICE.mp4)** · MP4 · 1:20 · 38.6 MB

The video and screenshots show **v3.15.11**, the development build used before final testing and debugging. All the features shown and their implementation are identical to those in **v3.21**.

![Visual Finisher · Image Gallery](docs/images/01_hero.webp)

*The screenshots show different settings. The installed panel displays v3.21.*

First published 2026-12-03 · Revised 2026-12-16 (KST)

![README views](https://visitor-badge.laobi.icu/badge?page_id=flynbird-cyber.Visual-Finisher&left_text=README%20views) [![AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0-blue)](LICENSE)

## Installation

Save your workflows and any temporary results you want to keep. Close ComfyUI. Download `Visual_Finisher_v3.21_Patch1.zip` from [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) and extract the whole `Visual-Finisher` folder into `ComfyUI/custom_nodes`. Check that the following file is in place, then restart ComfyUI and press **Ctrl+F5** in the browser.

`ComfyUI/custom_nodes/Visual-Finisher/__init__.py`

<details>
<summary>Installation · Git</summary>

`ComfyUI/custom_nodes/`

```sh
git clone https://github.com/flynbird-cyber/Visual-Finisher.git
```

</details>

### Update

Back up edited examples and close ComfyUI. Replace matching files in the same folder, including `i18n`. Keep just one installation. Move an old `ComfyUI-Restore-Studio` folder outside `ComfyUI/custom_nodes`. Restart, press **Ctrl+F5** and open a fresh copy of [SDXL Advanced](workflows/Visual_Finisher_SDXL_Advanced.json) in a new tab to see the new defaults. Test older workflows on a copy.

In a copy of an older compatible workflow, use <strong>Set up eight slots</strong> or <strong>Add 5–8</strong>. To change only guide size, edit it in each slot and click <strong>Apply</strong>. <strong>Defaults</strong> also resets other fields. Older node conversion depends on ComfyUI.

The [workflow](workflows/legacy/Restore_Studio_SDXL-v2.05.json) in the repository’s `workflows/legacy/` folder is for Restore Studio v2.05 only. Visual Finisher v3.21 does not support it.

## Restore Images

Open a workflow with a **Save Image** or **Preview Image** node. Click **Visual Finisher** in the toolbar and choose the output. Check <strong>Source Folder Settings</strong>, set <strong>Images to Restore</strong> to 1–3 for a first test and click <strong>Restore Images</strong>. The gallery starts in `ComfyUI/output` and shows the most recently modified files first, up to 20 per page.

<details>
<summary>Restore Images · Output Node · Finish Selected Image (Previous release)</summary>

![Restore Images](docs/images/02_gallery_restore.webp)

![ComfyUI · Output Node](docs/images/03_canvas_integration.webp)

![Finish Selected Image](docs/images/04_selection_toolbox.webp)

[Previous release · MP4 (24 s · 1.2 MB)](https://raw.githubusercontent.com/flynbird-cyber/Visual-Finisher/main/docs/media/visual-finisher-demo.mp4)

</details>

## Quick start

Open the included Advanced workflow. Under Checkpoint, select an installed SDXL model. Leave Hires fix off, pick an example under Style and click Generate Images. Find the images in Latest Batch.

The new Advanced workflow starts with Supercar 00 - Original. Choose any style from 00 to 05. To compare 04 Anime and 02 Watercolor before photorealistic refinement, temporarily turn off ADetailer.

### ✦ Run Post-Processing

Select one image. Click Auto Hires to include Hires fix for this run only, or Custom to use the checked stages exactly as shown. Compare Before and After. Use Save as… to keep a copy. You can also right-click the image and choose “Save as…” from the menu.

Each enlargement starts from the selected file. At 2×, **1360 × 768 → 2720 × 1536 → 5440 × 3072**. Reselect the original for a fair comparison. Memory estimates depend on batch size and available VRAM. Reduce the dimensions, scale or batch size if needed.

### Model folders

Supply your own SDXL checkpoint. For all four preset corrections, install **ComfyUI Impact Pack** and **Impact Subpack** as well as the four detectors below. Install optional nodes with ComfyUI Manager or in `ComfyUI/custom_nodes`, then restart and reopen the workflow. Click a locked row to see what is missing.

| Setting | Model | Folder |
| --- | --- | --- |
| Checkpoint | `zavychromaxl_v100.safetensors` | `ComfyUI/models/checkpoints/` |
| 1 · Face | `face_yolov8m.pt` | `ComfyUI/models/ultralytics/bbox/` |
| 2 · Hands | `hand_yolov8s.pt` | `ComfyUI/models/ultralytics/bbox/` |
| 3 · Whole person | `person_yolov8m-seg.pt` | `ComfyUI/models/ultralytics/segm/` |
| 4 · Clothing | `deepfashion2_yolov8s-seg.pt` | `ComfyUI/models/ultralytics/segm/` |
| Live Preview | `taesdxl_decoder.pth` | `ComfyUI/models/vae_approx/` |

On a compatible path, use <strong>Check to connect</strong> to connect a feature. The panel lists missing components and installed alternatives. Automatic bypasses clear when dependencies become available. Manual bypasses remain. **Ctrl+Z** undoes the connection on the canvas and **Ctrl+Y** restores it.

## Edit Prompts

Describe what you want on the left and what to avoid on the right. Click Apply or press Ctrl+Enter to send your edits to the canvas. On the canvas, Ctrl+Z undoes the last application.

In the Advanced workflow, typing or pasting into a standard prompt on the canvas turns off Dynamic Prompts for that side only. Click Generate Images to see the result. Turn the switch back on to reuse the saved dynamic text.

Esc hides the editor and keeps the draft. Cancel discards your edits. Use Load file to bring in a saved pair. Use Save file or Ctrl+S to save the pair.

## Style · Style files

＋ Add style puts the current pair in the open collection. Use Style files to switch collections or rename a style. To edit a read-only CSV collection, save a JSON copy first.

To save a pair as its own file, choose Default folder or User folder. Accept the suggested name or type your own. The default location is ComfyUI/user/default/Visual-Finisher/styles/.

Use **Ctrl+S** in the editor to save a prompt pair without applying it. For a read-only CSV, import a JSON copy. Switching collections alone leaves the canvas prompts intact. In the fixed folder, confirming deletion removes the whole file and all its entries.

| Folder | Default folder | User folder |
| --- | --- | --- |
| `ComfyUI/user/default/Visual-Finisher/styles/` | `Style001.json` | `UserStyle001.json` |
| `ComfyUI/user/default/Visual-Finisher/memos/` | `Memo001.txt` | `UserMemo001.txt` |

### Examples

Supercar 00 - Original · Supercar 01 - 3D Render · Supercar 02 - Watercolor · Supercar 03 - Oil Painting · Supercar 04 - Anime · Supercar 05 - Cyberpunk

<details>
<summary>Edit Prompts · Style files</summary>

![Edit Prompts](docs/images/09_prompts.webp)

![Style](docs/images/10_styles.webp)

</details>

## Generation Settings

Change Width and Height or swap them with the curved arrow. Steps controls the number of sampling steps. CFG controls how strongly the prompt guides the image. To compare a single change, turn off Random Seed and reuse the same seed.

Batch Count sets the number of runs. Batch Size sets the images per run. Three runs of two produce six images. ■ Stop Current stops one run. ■ Stop Entire Batch also cancels the remaining work in this batch.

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

<details>
<summary>Sampler · Scheduler · Live Preview</summary>

![Sampler](docs/images/12_sampler.webp)

![Scheduler](docs/images/13_scheduler.webp)

![Live Preview · Base Generation](docs/images/08_generation_console.webp)

</details>

## Post-Processing · Detailer

Hires fix enlarges the image and redraws details. Scale sets the enlargement. Higher Denoise can change more of the original. Refiner uses a finishing model. You can enable FreeU V2 separately for generation and post-processing.

Enable ADetailer and choose a numbered slot under Detailer. Check the detector model, edit the prompts, then click Apply. Enabled slots run in numerical order. The example starts with slots 1–4 enabled and 5–8 off. Make sure the required models are installed.

Enable Live Preview and use Preview Stages to choose what to watch. If you see a memory warning, reduce the resolution, batch size or upscale factor. Actual memory use can differ from the estimate.

Empty prompts inherit the incoming conditions. A star marks pending edits. Click <strong>Apply</strong> in each edited tab, then save the workflow. To test face correction alone, leave only slot 1 active, turn off Hires fix and Refiner, select the original and click <strong>Custom</strong>.

Live previews clear between slots. When several are active and a frame cannot be identified, processing continues with a notice. The longest preview edge can reach 4096 px independently of the saved image size.

![Cancel Post-Processing · ADetailer preview](docs/images/05_postprocess_progress.webp)

## Image Gallery · Result Images

For saved pictures, use Choose Source Folder…, set Images to Restore and click Restore Images. The default source is ComfyUI/output. Use Load Generated Images for images generated on the canvas.

Choose a thumbnail and click View Larger. Use 1:1 to inspect actual pixels or Fit to Window to see the entire image. Drag to pan when zoomed in.

## Result Storage

Use Choose Results Folder… to keep post-processed images. Files saved with Use Temporary Folder may disappear after a restart. The workflow output node controls where newly generated images are stored.

Each run creates a subfolder in the selected results folder. To keep comparisons across restarts, store both originals and results outside the temporary folder and enable <strong>Resume history after restart</strong>. The output node controls normal generation.

Double-click to enlarge, use the wheel to zoom and drag to pan. **1:1** shows actual pixels. **Esc** returns to the panel. Right-click to copy the image or inspect its metadata. Check embedded prompts before sharing a PNG.

In Nodes 2.0, returning to the grid clears the last selection. Open the image and wait for it to load before using **Original** or <strong>Finish Selected Image</strong>. Visual Finisher verifies the target again before submission.

<details>
<summary>View Larger (Previous release)</summary>

![View Larger](docs/images/07_view_larger.webp)

</details>

## User Manual

Visual Finisher keeps the image at the center of your work. The controls you use most sit beside the preview so you can adjust settings and judge the results without moving between nodes.

## Memo · Notice

Click Memo on the left to paste settings, edit prompt text or collect ideas. The draft stays in this browser and does not change your workflow. Save important notes to a file before clearing browser data.

Choose Save file. Accept Memo001.txt or enter a name in ComfyUI/user/default/Visual-Finisher/memos/. Choose User folder for another location and a name starting at UserMemo001.txt. Load file reads UTF-8 text. Save edited notes under a new name to keep both versions.

Drag the title bar to move a window. Drag the lower right corner to resize it. Notices stay until you click ×. A normal stop appears only in the status line. The notice window shows the original error message from ComfyUI. To change languages, look for Language beside the globe.

<details>
<summary>Memo</summary>

![Memo](docs/images/11_memo.webp)

</details>

### 🌐 Language

The first selector syncs 11 languages with ComfyUI. Ukrainian changes only the panel. Selecting a basic language resumes synchronization. The browser remembers the choice. Missing text appears in English.

## License and contact

The Standard Edition is free under [GNU AGPL-3.0](LICENSE). The separate Enterprise & Research Edition is in design. Its target is to manage records for up to **20 billion images**. Contact the developer for commercial licensing, deployment, technical consulting or collaboration.

Copyright (C) 2026 Taesoo Hong · [u/FOR_000](https://www.reddit.com/user/FOR_000/) · [flynbird-cyber](https://github.com/flynbird-cyber) · <for999dev@gmail.com>

Other projects · [Restore · AUTOMATIC1111](https://github.com/flynbird-cyber/Restore)

---

Technical guide · [English](docs/reference/guide-en.md) · [한국어](docs/reference/guide-ko.md) · [Development history (EN / 한국어)](docs/reference/history.md)

[Release notes](RELEASE_NOTES.md) · [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases)
