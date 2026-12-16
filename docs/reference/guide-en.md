# Visual Finisher for ComfyUI v3.21

🌐 Language · [User guide](../../README.md) · [Release notes](../../RELEASE_NOTES.md)

**First public release** 2026-12-03

**Revised** 2026-12-16 (KST) · [v3.21 release notes](history.md)

**Bring your saved images back into ComfyUI.** Restore up to **20,000** PNG, JPEG or WebP files, choose a thumbnail and run post-processing on that image. You can also generate batches, compare results and save a copy. Visual Finisher is free and open source. Gallery restoration needs no checkpoint or additional gallery extension. [한국어 설명서](guide-ko.md)

**Enterprise & Research Edition (Design Stage)** is a separate edition for organizations that manage large image collections. The design target is to manage records for up to **20 billion images**. For deployment and technical consulting inquiries, contact `for999dev@gmail.com`.

![Visual Finisher panel and image gallery](../../docs/images/01_hero.webp)

The panel screenshots were captured in v3.15.11 during development. The installed toolbar and panel show **v3.21**. The images show different settings and may differ from the defaults.

## Quick Start

1. **Install Visual Finisher.** Save your workflows and any temporary results you want to keep. Close ComfyUI. Extract `Visual_Finisher_v3.21_Patch1.zip` from [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) and place the `Visual-Finisher` folder in `ComfyUI/custom_nodes`. For Git installation, see below. Use only one method.
2. **Check the folder.** Look for `ComfyUI/custom_nodes/Visual-Finisher/__init__.py`. Restart ComfyUI and press **Ctrl+F5** in your browser.
3. **To browse saved images**, open a workflow with a Save Image or Preview Image node. Click **Visual Finisher** in the toolbar and select **Restore Images**. The gallery loads up to 20,000 PNG, JPEG or WebP files, most recently modified first. The default folder is `ComfyUI/output`. Restoring images requires no checkpoint.
4. **To generate an image**, open the Advanced example. Select your installed SDXL model in **Base SDXL · Select checkpoint** or the panel’s **Checkpoint** menu. Leave **Hires fix** off and click **Generate Images**. The base image appears in **Latest Batch**.
5. **To enlarge one image**, use Advanced with a checkpoint selected. Pick an image from the gallery or latest batch and click **Auto Hires** under **✦ Run Post-Processing**. This includes Hires fix for this run and keeps all other selected stages. **Custom** runs only the checked stages. Compare **Before** and **After**. To keep a copy, click **Save as…** above the image or right-click the image and choose **Save as…**. The default results folder is temporary.

**Updating a ZIP installation** — Close ComfyUI. Copy the entire new folder over the same `Visual-Finisher` folder and replace matching files. Avoid nesting a second folder inside it. Save custom copies of any edited examples first. If your previous folder is named `ComfyUI-Restore-Studio`, move it outside `custom_nodes` first.

**After updating**, save your work and open a fresh copy of the bundled Advanced example. Look for two rows of detailer tabs and both FreeU V2 switches just below **ADetailer** in Post-Processing. Check **guide size** in slots 5–8 as well. The standard preset is 1024.

Both ZIP and Git installations use `web/studio.js` and `web/studio.css`. If an old test build left `studio-xxxxxxxx.js` files behind, the server serves a temporary copy of just the two current files. The originals are untouched. If an older panel persists or temporary storage fails, back up the old installation outside `custom_nodes`, install one complete folder, restart ComfyUI and press **Ctrl+F5**.

## SDXL workflow

Open [Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json) in ComfyUI. This is the one bundled workflow. You can also open your own graph and use automatic setup on compatible paths.

Start at **1360×768 (85:48)** with 47 steps, CFG 7, Euler a, Karras, a random seed and batch size 1. The preset checkpoint is `zavychromaxl_v100.safetensors`. Choose an installed SDXL checkpoint if needed. Models are supplied separately.

**Hires fix starts off.** Enable it for 2× enlargement with 10 steps and 0.10 denoise. The first enlargement of a 1360×768 image produces 2720×1536. To see the base image alone, leave Hires fix off and disable ADetailer. Each additional enlargement starts from the selected image.

**Missing components.** When the workflow opens, Visual Finisher bypasses optional branches with missing packages. Plain prompt text replaces Dynamic Prompts. Images skip ADetailer when Impact Pack or Impact Subpack is missing. A missing detector disables the affected slot. Select a locked row for instructions. Use ComfyUI Manager to install missing nodes or install the packs in `ComfyUI/custom_nodes/`. Restart ComfyUI and reopen the workflow. Automatic bypasses are released once dependencies are available. Your manual bypasses remain in place.

For all four default passes, install both Impact packs. Put `face_yolov8m.pt` and `hand_yolov8s.pt` in `ComfyUI/models/ultralytics/bbox/`. Put `person_yolov8m-seg.pt` and `deepfashion2_yolov8s-seg.pt` in `ComfyUI/models/ultralytics/segm/`. Restart and reopen the workflow. Press `.` to fit the graph and locate the detector nodes.

### Compare the default prompts

Open a fresh copy of the bundled Advanced workflow. **Supercar 00 - Original** is already selected. It uses the former Cinematic lighting and composition. It places one adult woman in a tailored suit on the right and a futuristic supercar on the left. Choose your checkpoint and click **Generate Images**. With positive Dynamic Prompts enabled, the prompt draws one of ten paint colors. The framing and color can vary by checkpoint and seed.

- For a base image, disable **Hires fix** and **ADetailer** and click **Generate Images**.
- Select the result and click **Auto Hires** to enlarge it once.
- To compare face correction alone, disable Hires fix, enable ADetailer with only slot 1 active, apply the changes, then select the original and click **Custom**.

In Advanced, both **Dynamic Prompts** switches start on. Each generator starts with the same text as the corresponding base prompt. Selecting a style updates all four fields. Click **Revert** to restore the original text.

On the Advanced canvas, typing or pasting into **Positive prompt** or **Negative prompt** turns off Dynamic Prompts only for that side. Generate a new image to see the change. Turn the switch back on to reuse the stored dynamic text. Loading a workflow keeps your saved switches. If you edited a standard prompt before installing this version, turn off that switch once or paste the text again.

### Edit and save the main prompts

Choose **Edit Prompts** beside Checkpoint. The positive field opens on the left and the negative field on the right. Each grows with its text. The label shows which route will change. If the standard and dynamic texts match, both update together. Otherwise only the currently selected route on that side changes. This leaves the Detailer and the six examples intact.

- **Keep a draft.** Typing saves locally in the browser when available. Press **Esc** or click **Edit Prompts** again to hide the editor. Reopen it in the same browser with the same workflow, output and original prompts to recover a draft. If draft storage is unavailable, use **Save file**.
- **Save file** (Ctrl+S inside the editor) opens the default save dialog. **Load file** accepts a one-style JSON file or a previous Visual Finisher prompt pair. Loading and saving do not apply edits to the canvas.
- **Apply** (Ctrl+Enter) updates the current canvas in one undo step. Save the workflow in ComfyUI to keep the change in its file. **Cancel** discards the draft. Applying and cancelling both clear the local draft.

### Save prompt pairs and manage style files

| Control | What it does |
| --- | --- |
| Default folder, right | Save the edited pair as `Style001.json` or the next available number. You can rename and delete style JSON files here. The directory is fixed. |
| User folder, left | Choose a location in the native Save As dialog. File names start at `UserStyle001.json`. The next dialog starts in the last user save location. |
| ＋ Add style | Add the edited pair to the open collection under a name, without creating a separate file. |

The standard directory is `ComfyUI/user/default/Visual-Finisher/styles/`. Other profiles use the same subfolder in their own user directory. The panel creates it automatically and prepares a personal collection on first use if the folder is empty. Selecting a custom directory leaves the default path unchanged.

Each prefix uses its own first available number in the destination folder. Accept the suggestion or type a name. If you navigate elsewhere and accept the unchanged suggestion, the number is checked again in the final directory. Existing files are protected. Confirming deletion in the default dialog permanently removes the entire selected file and all of its entries.

### Switch collections

1. Choose **Style files** in the toolbar, then **Default folder**, **User folder** or **Change folder**. Quick saves leave the active collection intact. Select a saved file here to use its styles.
2. Choose a file, search by name, then select **Use style** or choose a style from the toolbar. Switching files alone keeps both canvas prompts intact. Apply or cancel pending edits before selecting a style.
3. **New file** starts an empty collection. **Save as** copies the open collection. **Import CSV / JSON** creates a new JSON file. A UTF-8 Automatic1111 `styles.csv` uses the header `name,prompt,negative_prompt`. Quoted commas, newlines, repeated names and original order are preserved. CSV sources remain read-only.
4. To update an entry, edit its prompts, then choose the same entry under **Style files** and select **Update style**. Rename and Delete here affect the selected entry. File deletion is separate in the default folder dialog.

The panel remembers your file and folder. Reopen the list or use **Refresh** after moving files in Windows. The built-in examples remain available even if a file goes missing. For file management, open ComfyUI locally using localhost or 127.0.0.1. A browser download of one prompt pair remains available on remote connections.

### Try the six styles

The **Style** menu offers 00 Original, 01 3D Render, 02 Watercolor, 03 Oil Painting, 04 Anime and 05 Cyberpunk. Compare 04 Anime and 02 Watercolor with the same checkpoint. For a first comparison, temporarily turn off **ADetailer** to see the image before the photorealistic refinements in slots 1–4.

Choosing a style replaces **both** prompts on the canvas. In Advanced it also updates both **Random Prompts** inputs. The switches, checkpoint, resolution and seeds stay as you set them. Click **Generate Images** to render. With no style selected, the supplied prompts stay in place.

**Revert** restores the text from before your first selection, even after trying several styles. Manually editing a prompt starts a new comparison. The Examples list updates with Visual Finisher, even in older workflows. Your style files and custom workflow entries remain separate. Opening a workflow leaves your current prompts unchanged. During generation the menu stays visible and locks until the batch ends. If you see **Check prompt connections**, verify both prompt inputs on the canvas.

To check face detailing separately, select a portrait with a clearly visible face, enable **ADetailer**, click **Custom**, and compare **Before** and **After**. Keep **Hires fix** and **Refiner** off for that check.

## A tour of the panel

**Restore the gallery.** Set the number of images to look for, check **Source Folder Settings** and click **Restore Images**. Select a thumbnail or change pages below the preview.

<details>
<summary>Edit prompts, try the six examples and save a note</summary>

![Positive on the left and negative on the right](../../docs/images/09_prompts.webp)

![Six Supercar styles from Original to Cyberpunk](../../docs/images/10_styles.webp)

![Memo with Load file and Save file](../../docs/images/11_memo.webp)

</details>

<details>
<summary>Choose a sampler and scheduler, then watch generation</summary>

![Sampler menu for base generation and Hires fix](../../docs/images/12_sampler.webp)

![Scheduler menu with Karras selected](../../docs/images/13_scheduler.webp)

![Generation progress and live ADetailer preview](../../docs/images/08_generation_console.webp)

</details>

<details>
<summary>Inspect the selected result during and after post-processing</summary>

![Live face preview and Cancel Post-Processing](../../docs/images/05_postprocess_progress.webp)

</details>

<details>
<summary>Earlier release · gallery, canvas controls and demo video</summary>

![Gallery restoration](../../docs/images/02_gallery_restore.webp)

![Large viewer](../../docs/images/07_view_larger.webp)

![Visual Finisher toolbar on the canvas](../../docs/images/03_canvas_integration.webp)

![Finish Selected Image in the selection toolbar](../../docs/images/04_selection_toolbox.webp)

[MP4 · 24 s · 1.2 MB](https://raw.githubusercontent.com/flynbird-cyber/Visual-Finisher/main/docs/media/visual-finisher-demo.mp4)

</details>

## Detailed Guide

### User Manual, Memo and notices

Click **User Manual** at the upper left for a continuous, scrollable guide. Keep it open while you work. Drag a title bar to move a window or its lower right corner to resize it. Click × to close. The notice window groups repeated messages. A normal stop appears only in the status line. The notice window shows the original error message from ComfyUI.

**Memo** is the first shortcut in the strip to the left of the image. The button stays in English. Its tooltip and window controls follow the panel language. Paste settings, edit prompt text or record ideas here without changing a workflow. This browser stores a draft as you type. Save important notes to files before clearing browser data or switching browsers.

Choose **Save file** for the fixed folder. It starts at `ComfyUI/user/default/Visual-Finisher/memos/Memo001.txt` with the standard profile. Choose **User folder** in that window for the native save dialog, starting at `UserMemo001.txt`. Accept the next free name or type a new one. Saving creates a new UTF-8 text file and leaves existing files untouched. **Load file** opens saved notes. You can also rename or delete files in the fixed folder. The file tools require a local ComfyUI connection.

### Panel language

The white globe and the label **Language** stay the same in every language. Use the first selector to the right of the product name for English, Korean, Japanese, Simplified Chinese, Traditional Chinese, French, Spanish, Russian, Brazilian Portuguese, Turkish or Italian. Changes apply immediately and follow the ComfyUI language setting in both directions. Choose Ukrainian in the second selector to change only the panel. Choose any basic language to resume synchronization.

The browser saves your selection. A missing phrase uses English. If a language pack fails, the panel uses English and retries without erasing your choice. Some secondary tips and technical identifiers stay in English. If ComfyUI reports an error without a message, the panel tells you that details are unavailable. Panel errors appear over the image. Keep the complete `i18n` folder with the installation. The bundled Advanced workflow is marked v3.21. A saved workflow keeps its own settings.

Official downloads are available only from this GitHub repository.

Each version is a standalone package. Back up workflows you want to keep. Compatibility with older workflows is not guaranteed. Use ComfyUI’s official node replacement where available. We strongly recommend moving fully to the new version.

1. Save your work and any temporary results, then close ComfyUI. If the installation method or extension folder name changes, keep the old installation outside `ComfyUI/custom_nodes`. Choose one method below.
   - **Release ZIP** — Download `Visual_Finisher_v3.21_Patch1.zip` from [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases). Extract it and place the `Visual-Finisher` folder in `ComfyUI/custom_nodes`.
   - **Git** — Open a terminal in `ComfyUI/custom_nodes` and run `git clone https://github.com/flynbird-cyber/Visual-Finisher.git`.

   Keep one installation. Verify that `__init__.py` is directly inside the `Visual-Finisher` folder.
2. Restart ComfyUI and press **Ctrl+F5** in your ComfyUI browser tab. Your existing workflow stays on the canvas. Click **Visual Finisher** in the top toolbar to open the panel. Click **×** in the upper-right corner of the panel to return to the ComfyUI workflow canvas.
3. Enter a value in **Images to Restore**. The default is **20,000**, the range is **1–20,000**, and each gallery page shows up to **20 thumbnails**. Click **Restore Images** to load PNG, JPEG, and WebP images with the most recently modified first. Under **Source Folder Settings**, click the current folder to open the system folder picker. Click **Use Default Folder** to return to the ComfyUI output folder. To bring in images already shown in the selected ComfyUI output node, click **Load Generated Images**.

   Updates keep your saved folder settings and valid restore count. To find an image you just generated or return to the image you were viewing after accidentally clicking **Run**, set the restore count to **1–3** and click **Restore Images**. The newest saved images appear first. If more images were saved in the meantime, increase the count as needed.

4. To try post-processing with Advanced, open `workflows/Visual_Finisher_SDXL_Advanced.json` from the installed extension folder in ComfyUI. In the **Base SDXL · Select checkpoint** node, choose an SDXL checkpoint from `ComfyUI/models/checkpoints`. Enter the positive prompt in **Positive prompt** and the negative prompt in **Negative prompt**. Select a restored image and click **Auto Hires**.
5. Review the output in **Result Images**. Use **Before** and **After** to move one step at a time through the original and its results. The panel shows the current position, such as **Original** or **Result 3 / 5**. **Image Gallery** returns to your last selection and page. In the panel, scroll over the image to zoom and drag the enlarged image to pan. Double-click the image or choose **⛶ View Larger** to open the inspection view. Hover over the image to see how to zoom with the wheel or open the inspection view with a double-click. In the inspection view, **↑** zooms in and **↓** zooms out. In the panel and the inspection view, **1:1** shows actual pixels and **Fit to Window** fits the whole image without cropping or stretching. Like the live preview, the completed image scales up to fit a larger window. The saved resolution stays the same. In the inspection view, a single click toggles between those two views. Double-click the image, press `Esc`, or click **×** to return to the panel and resume your previous view of the same image. Click **Back to ComfyUI Canvas** to return directly to the canvas. Use the left and right arrow keys to browse. A yellow border marks the selected thumbnail. Thumbnails start at the left. Image navigation and page controls are at the far right. Enter a page number to jump directly. **Page Up** and **Page Down** move one page at a time, and **Home** and **End** jump to the first and last pages. These keys also work when the thumbnail gallery has focus.
6. Right-click an image to access **Save as…**, **Copy image**, **View at 1:1**, and **Image information**.

## Generate from the panel

1. Open your workflow, then open Visual Finisher. If the workflow has multiple **Save Image** or **Preview Image** outputs, select the output you want to inspect in the panel. The list shows the node ID, its title and the filename prefix when available.
2. Set **Batch Count** to the number of executions to submit to the ComfyUI queue. Set **Batch Size** to the number of images in each execution. Batch Count follows the ComfyUI toolbar. Batch Size follows the single editable `batch_size` widget on the selected output's generation path. If the workflow controls this value through a connection or multiple nodes, set it on the canvas.
3. Click **Generate Images**. **Latest Batch** shows the images returned by the selected output, with a thumbnail for each image. For example, with a count of 3 and a size of 10, the panel replaces the thumbnail set after each completed execution. The inspection view updates with the same batch. Use **Image Gallery** to restore earlier files or select an image in **Latest Batch** to post-process it after generation ends. Completed images stay available.

### Stop generation

- For one run, **Stop Generation** requests cancellation of that run.
- For several runs, **Stop Current** targets just the running execution. Its batch size may cover several images. The next queued run continues.
- **Stop Entire Batch** stops further panel submissions and requests cancellation of the running and waiting jobs in this batch. Other batches stay in the queue.

A stop request can arrive after a run finishes. Saved images remain available. The final count separates completed, cancelled, failed and unsubmitted runs. The final percentage is the share of requested runs that completed. For example, three completions and one cancellation out of four runs give 75%. If the panel cannot confirm a stop, check the ComfyUI queue before retrying.

If the panel cannot read the native queue controls in your frontend layout, use the canvas **Run** button and **Load Generated Images** in Visual Finisher.

**Overall** and **Current Stage** are shared by image generation and post-processing. During generation, Overall estimates the batch progress from completed runs and the active run. Current Stage shows the active node and any steps reported by ComfyUI. A completed batch shows 100% once all requested runs have succeeded.

### Generation settings and checkpoint selection

- The panel blocks generation when a required model is missing from the active path. Follow the model and folder hint. A disabled branch does not require its optional model.
- If **Checkpoint** is empty or you see a `ckpt_name` error, check for an SDXL checkpoint in `ComfyUI/models/checkpoints/`. Restart ComfyUI after adding a file, then select the file by name. Press `.` to fit the entire workflow on the canvas.
- Under **Resolution**, pick an aspect ratio or enter the width and height. Click **↻** to swap them. For example, choose 16:9 for 1280×720 and click **↻** for 720×1280. Advanced starts at 1360×768 (85:48). The 1:1 preset sets 1024×1024.
- Sampler and Scheduler apply to both base generation and Hires fix, even when Hires fix is off. Adjust each of the eight detailers separately on the canvas. All ten start with Euler a (euler_ancestral) and Karras (karras).
- **Steps** and **CFG** under **Base Generation** affect the base sampler. The example starts with **Random Seed** enabled. Entering a base seed manually fixes that seed. Turning **Random Seed** back on immediately draws a new seed for the next run. The saved workflow keeps the seed mode for each sampler.
- **Scale**, **Hires Steps** and **Denoise** under **Hires fix** affect only the enlargement pass. Advanced defaults to 2×, 10 steps and 0.10. The panel and canvas share these settings. If a field is locked, check for a running job and inspect the node connections.

## First test on a clean Windows Portable installation

Extract a fresh Windows Portable copy to a separate folder. For this test, use the Advanced SDXL workflow. Install Visual Finisher, put one SDXL checkpoint in `ComfyUI/models/checkpoints`, and copy a few test images into `ComfyUI/output`. Open ComfyUI in a private browser window to start with fresh Visual Finisher settings. Open Advanced and select the installed checkpoint.

1. Restore the test images, run **Hires fix** on one image, and save the result. Repeat with the same image and settings when comparing later runs.
2. Test **FreeU V2** with the switches in the supplied workflow and panel. ComfyUI includes this node. The base-generation switch applies to a normal ComfyUI run, and the post-processing switch applies to the Hires model path.
3. For a workflow with LoRAs, put them in `ComfyUI/models/loras` and connect a built-in **Load LoRA** node to the MODEL and CLIP paths.
4. Install and test **Dynamic Prompts** and **ADetailer** one at a time. Restart ComfyUI after each installation, then check the feature in the panel. For a YOLO detector, install **Impact Pack** and **Impact Subpack**, put the detector model in `ComfyUI/models/ultralytics/bbox` or `segm` according to its type, and select it in **UltralyticsDetectorProvider**.

## Canvas toolbar

Enter a count to the left of **Restore** in the canvas toolbar. This field and **Images to Restore** in the panel share the same saved value. Click **Restore** or **Restore Images** with the mouse to start. Pressing Enter in the count field leaves the current image on screen.

The yellow outline groups the Visual Finisher controls. **Restore** displays up to 20 images per page in a **Save Image** or **Preview Image** node. Use the left and right toolbar arrows to browse pages. If the workflow has several output nodes, select the one you want first. Click a thumbnail to open the image, then press the keyboard's **Left / Right** arrow keys to view the previous or next image. In the standard canvas view, double-click an enlarged restored image or click its blue **×** to return to the same thumbnail grid.

Restoration scans the selected folder, then shows restored thumbnails divided by the requested count above **Overall**. If fewer images are available, progress reaches 99% at the last thumbnail and 100% when restoration finishes. Only the first restore request runs. Changes to the count apply to the next request. The workflow and output selected when a restore starts receive its images.

**Nodes 2.0** users with multiple images can use **Original** and **✦ Finish Selected Image** once an image has loaded in the output node. Returning to the grid with the grid button or Esc clears the selection in Visual Finisher. Open an image again and wait for it to load before continuing.

Click an image in the output node and press the yellow **✦** to run the post-processing stages enabled in the graph. With a single image, you can press **✦** directly. The result appears in the same output node. To use **Original** while the thumbnail grid is visible, select an image first. **Original** opens the original associated with the selected image. **Visual Finisher** opens the full panel. The toolbar uses the source and result folders configured in the panel.

**✦ Finish Selected Image** appears in the selection toolbar for an output with a connected post-processing stage. Select a thumbnail if the output contains several images. ComfyUI's own run controls stay in the selection toolbar. The panel's output selector follows the canvas and selects the same canvas node when changed. With ComfyUI's job-specific cancellation available, **Cancel Post-Processing** replaces both panel buttons while a job is active and targets that job. On older ComfyUI versions without job-specific cancellation, use the ComfyUI job list.

## Result storage

This setting controls where post-processing results are saved. For regular image generation from the panel, the selected workflow output node determines where images are stored.
- **Default** — Results go to ComfyUI’s temporary folder and follow ComfyUI’s cleanup settings. ComfyUI may clear this folder when it restarts.
- **Keep every result** — In **Result Storage** at the upper right of the panel, click **Choose Results Folder…** and select or create a folder in the system dialog. The header shows the full path, wrapping to two lines. Scroll the path to see any additional lines. Each subsequent post-processing run puts all its PNG results in a new subfolder of the selected folder. You manage the files you keep there.
- **Save a result anywhere** — Right-click a result and choose **Save as…**. Choose a destination and filename in the system file picker when your browser supports it. Otherwise, your browser’s download settings apply. If you’ve set up a results folder, **Save as…** gives you a separate copy of the PNG at the destination you choose.
- **Resume history after restart** is off by default. Enable it to remember histories whose originals and results are stored outside the temporary folder. After restarting ComfyUI, open the panel to load the saved histories. Turning it off and confirming clears the restart history record. The current session's results and saved image files remain available. If you turn it back on, saving resumes with newly completed results.
- Both storage buttons stay visible. A check mark shows where the next post-processing results will be stored. Click **Use Temporary Folder** to switch back to the temporary folder.

## Connect your workflow

### Connect from the panel

1. Choose the **Output Node**. Start with an SDXL workflow that has one base sampler and a VAE Decode output.
2. Check a feature marked **Check to connect**. The panel reuses existing switches and adds the required nodes. It inserts a Base Image node after decoding if needed. If you start with post-processing FreeU V2 and there is no post-processing sampler, it also connects Hires fix.
3. Face detailing requires Impact Pack and Impact Subpack. If the default face detector is missing, select another installed face detector. Place upscale models in `ComfyUI/models/upscale_models/`. The panel lists missing items and their folders. Visual Finisher never installs them automatically. Restart ComfyUI after installing them.
4. Close the panel and press **Ctrl+Z** once on the canvas to undo all nodes and connections added by that check. Press **Ctrl+Y** to redo it. If the path is ambiguous or an edit would affect a shared node, separate the paths on the canvas first.

Changing a checkpoint and replacing a face detector are separate edits. If you selected them in that order, press **Ctrl+Z** once on the canvas to restore the detector and again to restore the checkpoint. New Prompt Stage nodes identify their positive or negative branch.

Newly connected slots 1–4 start with a random seed, 20 steps, CFG 7, Euler a, Karras and 0.50 denoise. New slots 5–8 also start with Euler a and Karras. The installed nodes supply their remaining settings except for guide size. Check the detector and prompts for each slot after automatic setup. Open the bundled Advanced example to use its face, hand, person and clothing presets. Positive and negative Dynamic Prompts have independent random seeds. Direct post-processing draws fresh seeds for active nodes in random mode after checking for reusable prompt text.

When a selected PNG contains expanded Dynamic Prompts text, the panel checks the node, template and seed before drawing a new seed. It ignores a nonnumeric cache marker (`is_changed` with `NaN`) while reading a copy. If the information cannot be parsed, it uses the current workflow. The original PNG and its saved metadata remain unchanged.

### Connect on the canvas

Place **Visual Finisher · Base Image** after the node that decodes the base image. Connect its output to your post-processing chain and send the final image to an existing **Save Image** or **Preview Image** node. Use one **Base Image** node per output.

If **FaceDetailer** already feeds **Save Image**, connect **Base Image** to the FaceDetailer's image input and to an **Image Stage** node's `on_false` input. Set that Image Stage to `detailer`. Connect the FaceDetailer's image output to `on_true` and send the Image Stage's output to **Save Image**. Leave the stage enabled to keep applying FaceDetailer during regular generation.

Processing order is **Hires → Refiner → ADetailer → Ultimate SD Upscale**. Hires fix and Refiner start off and Ultimate SD Upscale connects on demand. In the bundled Advanced workflow, ADetailer starts with slots 1–4 enabled when the required nodes and models are available.

Use **Output Node** to choose an output when the workflow has several. The panel keeps your choice when reopened in the same workflow. Each editable checkbox controls the corresponding node switch, including on regular ComfyUI runs that use that path. Save the workflow to keep your changes.

The panel indicates whether stages are in use and identifies missing nodes, connections or models. Directly connected **Dynamic Prompts** are controlled in the graph. Connect separate Prompt Stage switches to control the positive and negative branches individually in the panel.

**Sampling Steps · 1–150** controls the single KSampler used for base generation. The default is 47. In Advanced, **FreeU V2 · Base Generation** in the panel controls the corresponding canvas switch. Both FreeU switches are below ADetailer in Post-Processing. Base Generation starts on and affects the full base sampling pass. Post-Processing starts off. A change takes effect the next time you queue a generation job.

| Feature | Setup |
| --- | --- |
| Hires fix | Advanced scales the image, encodes it with a tiled VAE, resamples it, and decodes it with a tiled VAE. Resampling starts at **10 steps** and **0.10 denoise**. Adjust the steps and denoise in the Hires sampler and the resolution in the upscale node. |
| Refiner | The example reuses the base checkpoint for resampling. To use a dedicated SDXL Refiner, connect the `MODEL`, `CLIP`, and `VAE` outputs of a separate **Checkpoint Loader** to the Refiner sampler, text encoder, and VAE nodes, respectively. |
| ADetailer | Use **Image Stage** as described above for a single FaceDetailer. For numbered tabs, start with Advanced or use automatic setup. Each slot uses a detector, **FaceDetailer**, **Detail Prompts** and **Detail Switch**. Pass each result to the next slot and connect the last output to the master Image Stage’s `on_true` input. |
| FreeU V2 | Advanced has separate Model Stages for the base sampler and the Hires sampler. Each switches between the original model and the FreeU model. **FreeU V2 · Post-Processing** controls the connected post-processing path. |
| Dynamic Prompts | Connect the **Random Prompts** node’s `STRING` output to the corresponding Prompt Stage’s `on_true` input and use a numeric seed. The Advanced example randomizes this seed after generation. Set `on_false` to the text to use when the stage is off. Send the stage output to the text encoders used for post-processing. Use the corresponding node or panel switch to enable each connected branch. Visual Finisher can reuse an expanded prompt saved in the selected PNG when the node, template, and seed match. Otherwise, it uses the current template and seed. |
| Ultimate SD Upscale | Connect the `IMAGE` output of **Ultimate SD Upscale** or **No Upscale** to the corresponding Image Stage’s `on_true` input. Configure the other inputs and tiling in that node. |

### Where to install extensions and models

| Feature | Component | Folder |
| --- | --- | --- |
| Base generation | SDXL checkpoint | `ComfyUI/models/checkpoints/` |
| ADetailer | ComfyUI Impact Pack and ComfyUI Impact Subpack | `ComfyUI/custom_nodes/` |
| Face and hand detection in Advanced | `face_yolov8m.pt` and `hand_yolov8s.pt` | `ComfyUI/models/ultralytics/bbox/` |
| Person and clothing segmentation in Advanced | `person_yolov8m-seg.pt` and `deepfashion2_yolov8s-seg.pt` | `ComfyUI/models/ultralytics/segm/` |
| Dynamic prompts | Dynamic Prompts | `ComfyUI/custom_nodes/` |
| Tiled upscaling | Ultimate SD Upscale | `ComfyUI/custom_nodes/` |
| Model-based upscaling | Upscale model | `ComfyUI/models/upscale_models/` |
| Sharper SDXL previews | `taesdxl_decoder.pth` | `ComfyUI/models/vae_approx/` |

After installing a package or model, restart ComfyUI and reopen the workflow. When prompted, select an installed model before enabling the feature.

## Folder selection

Open ComfyUI locally on the computer where it runs to use the system folder picker. On Windows, this works with the system folder dialog. On Linux, a desktop session with Python Tk is required for folder selection. Images from folders outside the ComfyUI output directory are shown in the Visual Finisher panel. Folders already configured through `RESTORE_STUDIO_IMAGE_ROOTS` remain available under **Configured folders**.

## Terminal progress

Visual Finisher shows its progress bars in an interactive terminal at ComfyUI log levels `INFO` (the default), `DETAIL`, or `DEBUG`. Starting ComfyUI with `--verbose WARNING` hides the Finisher’s routine progress and completion messages and its terminal bars. The panel continues to show progress.
The ComfyUI terminal shows completed runs out of the requested batch count for generation started from Visual Finisher. Post-processing has its own updating line with estimated overall progress, stage and elapsed time. It reports 100% after ComfyUI confirms successful completion. A final line reports completion, cancellation or failure. The built-in ComfyUI sampler may also show its own step counter.

Visual Finisher's progress and completion lines contain no prompt text. For generation and post-processing started from the Visual Finisher panel, the standard Random Prompts prompt-body message is suppressed and the warning shown when a template produces no prompt omits the template text. Other node packs control their own output.

## Using eight detailers

The right side contains Generation Settings, Post-Processing and Detailer. The blue box above **Load Generated Images** contains **Auto Hires** on the left and **Custom** on the right. Auto Hires is disabled when the Hires path cannot be identified. The Detailer button collapses the editor. The preview area adapts to the window. At 2048 × 1045, the reference image area is 1360 × 768. Set output dimensions separately. In small windows, the preview shrinks. Scroll within Generation Settings to reach **Generate Images**, or look for the blue outline around **Restore Images** in Post-Processing. In Detailer, **Defaults**, **Cancel** and **Apply** sit below the detector model.

Advanced shows slots 1–4 above 5–8. On the canvas, slots 5–8 sit to the right of 1–4. Save a copy of an older workflow and use **Set up eight slots** or **Add 5–8** on compatible paths. Check shared paths on the canvas.

- ADetailer controls the entire chain. With all four detectors available, slots 1–4 start enabled and the header reads **4 / 8**. Slots 5–8 start off. Each enabled slot receives the previous result in ascending order.
- In the bundled Advanced file, all eight slots have a guide size and maximum size of 1024. New nodes in an eight-slot chain start with a guide size of 1024 when the installed node supports it. This value is editable. Maximum size is a separate setting. The installed node defines the allowed range. Existing settings in saved workflows are preserved.
- Choose a model and set each prompt independently. A blank field inherits the incoming condition on that side. A filled field affects only this slot. An asterisk marks unapplied edits.
- **Apply** updates this slot on the canvas. **Cancel** discards its edits. **Defaults** stages the supported Advanced settings for an eight-slot chain while retaining the model, enable state and seed value. In an eight-slot chain, the guide size resets to 1024 when supported. You can edit it before clicking **Apply**. The random seed mode draws a new seed when reactivated. Save the workflow to retain applied edits across sessions.
- The number in a detail preview identifies the running slot. An empty correction mask is reported when the node returns one. Preview availability and effective resolution also depend on ComfyUI and the preview decoder.
- With multiple detailers enabled, the preview clears between slots and accepts only frames identified by job and node. When the server omits these identifiers, a notice appears and processing continues. A single active detailer still accepts legacy previews.

### Advanced detectors and processing order

Paths are relative to `ComfyUI/models/ultralytics/`. Supply the model files separately. The default sequence is face, hands, whole person, then clothing. A missing detector disables only the affected slots.

| Slot | Target | Detector | Initial state |
| --- | --- | --- | --- |
| 1 | Face | `bbox/face_yolov8m.pt` | On, face prompts |
| 2 | Hands | `bbox/hand_yolov8s.pt` | On, hand prompts |
| 3 | Whole person | `segm/person_yolov8m-seg.pt` | On, full-body prompts |
| 4 | Clothing | `segm/deepfashion2_yolov8s-seg.pt` | On, clothing prompts |
| 5–8 | Custom | `bbox/face_yolov8m.pt` | Off, both prompts blank |

**To process hands after the face**

1. In Advanced, check that **ADetailer** is on and slots **1** (face) and **2** (hands) are enabled. Verify the hand detector in tab **2**. If you change it, click **Apply** in that tab.
2. For a face-and-hands-only comparison, disable slots **3** and **4**. Click **Apply** in each tab. Leave slots 5–8 off. Check that only slots 1 and 2 are enabled, the asterisks are gone and the counter shows **2 / 8**.
3. Select an image with visible hands and click **Custom**. Slot 2 receives the face result from slot 1. **2 / 8** counts enabled slots. Check the preview for slot 2, any empty-mask notice and the resulting image to see whether hands were detected.

To update only the guide size in an existing eight-slot workflow, enter 1024 in **guide size** for slots 5–8, click **Apply** in each tab and save a copy. **Defaults** can reset other fields in that tab. To recover the original prompts, refer to the corresponding slot in a fresh Advanced example.

### Resolution check

Switch between generation and post-processing estimates below the two action buttons. Generation uses the base size. Post-processing uses the selected file dimensions. For example, a 1200 × 1200 image enlarged twice in succession at 2× reaches 2400 × 2400 and then 4800 × 4800. To avoid cumulative enlargement, choose the original again or turn off the enlargement stage.

Memory warnings are estimates. The estimated output pixel count multiplied by the simultaneous batch size triggers green caution at 2048², orange warning at 3072² and red danger at 4096². Lower total or available GPU memory can raise the level. Memory is checked again before submission. Unknown memory is displayed as unavailable. The estimates cannot guarantee a successful run, and custom nodes or latent rounding can change the actual dimensions.

White and green proceed directly. Orange, red or unknown dimensions require confirmation. **Return to settings** retains inputs without submitting. **Continue** uses the original settings. A repeated batch with the same dimensions is checked once. Native ComfyUI queue actions remain separate.

## Live preview

- **Live Preview** opens in the upper-left corner of the selected image at 20% of its displayed width and height. Both the full-image and ADetailer previews display the frames received from ComfyUI, up to **4096 px** on the longest side. The actual pixel dimensions appear on each preview as it plays.
- By default, a clean SDXL setup can display ComfyUI’s approximate preview. For sharper previews, place `taesdxl_decoder.pth` in `ComfyUI/models/vae_approx`. To raise the preview frame limit, add `--preview-size 4096` to your launch options and restart ComfyUI.
- With **Live Preview** and **ADetailer** enabled, you can position the ADetailer window before processing. Use the **ADetailer Window Size** slider to select **Small 25%**, **Medium 50%** (default), or **Large 100%** of the displayed image. Drag the title bar to move the window and the bottom-right corner to resize it freely. The browser remembers the window position and size. Set processing resolution in the Detailer tab or on the canvas.
- A preview appears when the active node sends an intermediate image. The stage progress bar follows the reported sampling steps. Overall progress is estimated from the stages.
- Result PNGs preserve the source PNG’s text metadata and include separate fields for the post-processing prompt and workflow information. Review the embedded text before sharing a PNG.

## Editions

| | Standard Edition | Enterprise & Research Edition |
| --- | --- | --- |
| Audience | ComfyUI users | Companies, research institutions, and studios |
| Scale | Restore up to 20,000 saved images at a time | Design target of managing records for up to 20 billion images |
| Status | v3.21 | Design stage |
| Availability | GitHub Releases or git clone | Deployment and technical consulting inquiries |

The Enterprise & Research Edition is designed separately for teams that need to find and review results in large image collections.

## License

Copyright (C) 2026 Taesoo Hong

The Standard Edition is licensed under the [GNU Affero General Public License v3.0 (AGPL-3.0)](../../LICENSE). For commercial licensing inquiries, contact `for999dev@gmail.com`.
