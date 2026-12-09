# Visual Finisher for ComfyUI v2.05

Batch-generate images, restore your image gallery, and inspect, post-process, and save selected results with this free, open-source extension for ComfyUI. Gallery restoration requires no separate gallery extension, additional packages, or models. [한국어 설명서](README_KO.md)

**Enterprise & Research Edition (Design Stage)** is a separate edition for organizations that manage large image collections. The design target is to manage records for up to **20 billion images**. For deployment and technical consulting inquiries, contact `for999dev@gmail.com`.

![Visual Finisher panel and image gallery](docs/images/01_hero.webp)

## 📢 Restore 2.01 is now available — for Stable Diffusion web UI only

**This update is not for ComfyUI or Visual Finisher.** Restore is a separate extension made only for **Stable Diffusion web UI** · **stable-diffusion-webui** · **Web UI** (AUTOMATIC1111, A1111, SD WebUI, Auto1111). It does not run in ComfyUI.

Restore 2.01 is now available for Stable Diffusion web UI:

* **More images:** Restore up to 5,000 images at once (previously 2,000).
* **Progress bar:** Estimated total time, remaining time, and actual elapsed time.
* **Sort order:** Newest first (default) or Oldest first.
* **Instant main preview:** The leftmost image opens as the full original, ready for ✨.
* **Smooth thumbnails:** Thumbnails load in batches of 200.
* **Cleaner panel:** A compact, one-line layout.

Details: [Restore 2.01 release](https://github.com/flynbird-cyber/Restore/releases/tag/v2.01) · [Update instructions](https://github.com/flynbird-cyber/Restore#updating-restore)

## Quick Start

1. **Install.** If you are updating, save any temporary results you want to keep before closing ComfyUI. Move only the previous Visual Finisher folder (possibly named `ComfyUI-Restore-Studio`) out of `ComfyUI/custom_nodes`. Download the ZIP from [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases), extract it, and place the `Visual-Finisher` folder in `ComfyUI/custom_nodes`. For a Git installation, run `git clone https://github.com/flynbird-cyber/Visual-Finisher.git` from `ComfyUI/custom_nodes`.
2. **Restart.** Restart ComfyUI and press **Ctrl+F5** in the ComfyUI browser tab.
3. **Open.** Open a workflow with a connected post-processing stage. For the included example, open `workflows/Restore_Studio_SDXL-v2.05.json` in ComfyUI. Place an SDXL checkpoint in `ComfyUI/models/checkpoints` if needed, then select it in **Base SDXL · Select checkpoint** and enter your prompts in **Positive prompt** and **Negative prompt**. Click **Visual Finisher** in the top toolbar.
4. **Restore.** Click **Restore Images**. The gallery loads the most recently modified images first, up to 20,000 per restore. On a fresh installation, place a PNG, JPEG, or WebP image in `ComfyUI/output` before clicking the button.
5. **Post-process.** Select a thumbnail and click **✦ Run Post-Processing**. When it finishes, use **Before** and **After** to compare the original with the result.

## Demo

https://github.com/user-attachments/assets/5589fc06-82ba-49ed-aa74-67aaec8acc5b

<details>
<summary>More screenshots</summary>

![Gallery after restoring saved images](docs/images/02_gallery_restore.webp)

![Visual Finisher controls and restored thumbnails on the ComfyUI canvas](docs/images/03_canvas_integration.webp)

![Finish Selected Image in the ComfyUI selection toolbar](docs/images/04_selection_toolbox.webp)

![Post-processing progress and ADetailer preview](docs/images/05_postprocess_progress.webp)

![Image inspection view with Fit to Window and 1:1 controls](docs/images/07_view_larger.webp)

![Batch generation progress and stop button in Visual Finisher](docs/images/08_generation_console.webp)

</details>

## Detailed Guide

Official downloads are available only from this GitHub repository.

1. For a first installation, close ComfyUI. For an update, save any temporary results you want to keep before closing ComfyUI. Move only the previous Visual Finisher folder out of `ComfyUI/custom_nodes`. It may be named `Visual-Finisher` or `ComfyUI-Restore-Studio`. Choose one installation method below.
   - **Release ZIP** — Download the Standard Edition ZIP from [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases). Extract it and place the `Visual-Finisher` folder in `ComfyUI/custom_nodes`.
   - **Git** — Open a terminal in `ComfyUI/custom_nodes` and run `git clone https://github.com/flynbird-cyber/Visual-Finisher.git`.

   Keep one installation. Verify that `__init__.py` is directly inside the `Visual-Finisher` folder.
2. Restart ComfyUI and press **Ctrl+F5** in your ComfyUI browser tab. Your existing workflow stays on the canvas. Click **Visual Finisher** in the top toolbar to open the panel. Click **×** in the upper-right corner of the panel to return to the ComfyUI workflow canvas.
3. Enter a value in **Images to Restore**. The default is **20,000**, the range is **1–20,000**, and each gallery page shows up to **20 thumbnails**. Click **Restore Images** to load PNG, JPEG, and WebP images with the most recently modified first. Under **Source Folder Settings**, click the current folder to open the system folder picker. Click **Use Default Folder** to return to the ComfyUI output folder. To bring in images already shown in the selected ComfyUI output node, click **Load Generated Images**.

   Updates keep your saved folder settings and valid restore count. To find an image you just generated or return to the image you were viewing after accidentally clicking **Run**, set the restore count to **1–3** and click **Restore Images**. The newest saved images appear first. If more images were saved in the meantime, increase the count as needed.

4. To use the included SDXL example, open `workflows/Restore_Studio_SDXL-v2.05.json` from the installed extension folder in ComfyUI. In the **Base SDXL · Select checkpoint** node, choose an SDXL checkpoint from `ComfyUI/models/checkpoints`. Enter the positive prompt in **Positive prompt** and the negative prompt in **Negative prompt**. **Hires fix** is already on. Select a restored image and click **✦ Run Post-Processing**.
5. Review the output in **Result Images**. Use **Before** and **After** to move one step at a time through the original and its results. The panel shows the current position, such as **Original** or **Result 3 / 5**. **Image Gallery** returns to your last selection and page. In the panel, scroll over the image to zoom and drag the enlarged image to pan. Double-click the image or choose **⛶ View Larger** to open the inspection view. Hover over the image to see how to zoom with the wheel or open the inspection view with a double-click. In the inspection view, **↑** zooms in and **↓** zooms out. **1:1** shows actual pixels, and **Fit to Window** fits the full image in the view. A single click toggles between those two views. Double-click the image, press `Esc`, or click **×** to return to the panel and resume your previous view of the same image. Click **Back to ComfyUI Canvas** to return directly to the canvas. Use the left and right arrow keys to browse. A yellow border marks the selected thumbnail. Thumbnails start at the left. Image navigation and page controls are at the far right. Enter a page number to jump directly. **Page Up** and **Page Down** move one page at a time, and **Home** and **End** jump to the first and last pages. These keys also work when the thumbnail gallery has focus.
6. Right-click an image to access **Save as…**, **Copy image**, **View at 1:1**, and **Image information**.

## Generate from the panel

1. Open your workflow, then open Visual Finisher. If the workflow has multiple **Save Image** or **Preview Image** outputs, select the output you want to inspect in the panel.
2. Set **Batch Count** to the number of executions to submit to the ComfyUI queue. Set **Batch Size** to the number of images in each execution. Batch Count follows the ComfyUI toolbar. Batch Size follows the single editable `batch_size` widget on the selected output's generation path. If the workflow controls this value through a connection or multiple nodes, set it on the canvas.
3. Click **Generate Images**. **Latest Batch** shows the images returned by the selected output, with a thumbnail for each image. For example, with a count of 3 and a size of 10, the panel replaces the thumbnail set after each completed execution. The inspection view updates with the same batch. Use **Image Gallery** to restore earlier files or select an image in **Latest Batch** to post-process it after generation ends. While generation is active, **Stop Generation** takes the place of **Generate Images** and cancels the running and queued executions of that batch. Completed images stay available.

If the panel cannot read the native queue controls in your frontend layout, use the canvas **Run** button and **Load Generated Images** in Visual Finisher.

**Overall** and **Current Stage** are shared by image generation and post-processing. During generation, Overall estimates the batch progress from completed runs and the active run. Current Stage shows the active node and any steps reported by ComfyUI. A completed batch shows 100% once all requested runs have succeeded.

## First test on a clean Windows Portable installation

Extract a fresh Windows Portable copy to a separate folder. For this test, use the supplied SDXL workflow. Install Visual Finisher, put one SDXL checkpoint in `ComfyUI/models/checkpoints`, and copy a few test images into `ComfyUI/output`. Open ComfyUI in a private browser window to start with fresh Visual Finisher settings.

1. Restore the test images, run **Hires fix** on one image, and save the result. Repeat with the same image and settings when comparing later runs.
2. Test **FreeU V2** with the switches in the supplied workflow and panel. ComfyUI includes this node. The base-generation switch applies to a normal ComfyUI run, and the post-processing switch applies to the Hires model path.
3. If your workflow uses LoRAs, place those files in `ComfyUI/models/loras` and connect a built-in **Load LoRA** node to the MODEL and CLIP paths. The supplied workflow uses plain prompts and works with an SDXL checkpoint alone.
4. Install and test **Dynamic Prompts** and **ADetailer** one at a time. Restart ComfyUI after each installation, then connect the corresponding nodes as described below. For a YOLO detector, install **Impact Pack** and **Impact Subpack**, put the detector model in `ComfyUI/models/ultralytics/bbox` or `segm` according to its type, and select it in **UltralyticsDetectorProvider**.

## Canvas toolbar

Enter a count to the left of **Restore** in the canvas toolbar. This field and **Images to Restore** in the panel share the same saved value. Click **Restore** or **Restore Images** with the mouse to start. Pressing Enter in the count field leaves the current image on screen.

The yellow outline groups the Visual Finisher controls. **Restore** displays up to 20 images per page in a **Save Image** or **Preview Image** node. Use the left and right toolbar arrows to browse pages. If the workflow has several output nodes, select the one you want first. Click a thumbnail to open the image, then press the keyboard's **Left / Right** arrow keys to view the previous or next image. In the standard canvas view, double-click an enlarged restored image or click its blue **×** to return to the same thumbnail grid.

Restoration scans the selected folder, then shows restored thumbnails divided by the requested count above **Overall**. If fewer images are available, progress reaches 99% at the last thumbnail and 100% when restoration finishes. Only the first restore request runs. Changes to the count apply to the next request. The workflow and output selected when a restore starts receive its images.

Click an image in the output node and press the yellow **✦** to run the post-processing stages enabled in the graph. With a single image, you can press **✦** directly. The result appears in the same output node. To use **Original** while the thumbnail grid is visible, select an image first. **Original** opens the original associated with the selected image. **Visual Finisher** opens the full panel. The toolbar uses the source and result folders configured in the panel.

**✦ Finish Selected Image** appears in the selection toolbar for an output with a connected post-processing stage. Select a thumbnail if the output contains several images. ComfyUI's own run controls stay in the selection toolbar. The panel's output selector follows the canvas and selects the same canvas node when changed. With ComfyUI's job-specific cancellation available, **■ Stop** on the **Overall** row sends a stop request for the active post-processing job. In other environments use the ComfyUI job list.

## Result storage

This setting controls where post-processing results are saved. For regular image generation from the panel, the selected workflow output node determines where images are stored.
- **Default** — Results go to ComfyUI’s temporary folder and follow ComfyUI’s cleanup settings. ComfyUI may clear this folder when it restarts.
- **Keep every result** — In **Result Storage** at the upper right of the panel, click **Choose Results Folder…** and select or create a folder in the system dialog. The header shows the full path, wrapping to two lines. Scroll the path to see any additional lines. Each subsequent post-processing run puts all its PNG results in a new subfolder of the selected folder. You manage the files you keep there.
- **Save a result anywhere** — Right-click a result and choose **Save as…**. Choose a destination and filename in the system file picker when your browser supports it. Otherwise, your browser’s download settings apply. If you’ve set up a results folder, **Save as…** gives you a separate copy of the PNG at the destination you choose.
- **Resume history after restart** is off by default. Enable it to remember histories whose originals and results are stored outside the temporary folder. After restarting ComfyUI, open the panel to load the saved histories. Turning it off and confirming clears the restart history record. The current session's results and saved image files remain available. If you turn it back on, saving resumes with newly completed results.
- Both storage buttons stay visible. A check mark shows where the next post-processing results will be stored. Click **Use Temporary Folder** to switch back to the temporary folder.

## Connect your workflow

Place **Visual Finisher · Base Image** after the node that decodes the base image. Connect its output to your post-processing chain and send the final image to an existing **Save Image** or **Preview Image** node. Use one **Base Image** node per output.

If **FaceDetailer** already feeds **Save Image**, connect **Base Image** to the FaceDetailer's image input and to an **Image Stage** node's `on_false` input. Set that Image Stage to `detailer`. Connect the FaceDetailer's image output to `on_true` and send the Image Stage's output to **Save Image**. Leave the stage enabled to keep applying FaceDetailer during regular generation.

The supplied workflow is laid out as **Hires → Refiner → ADetailer → Ultimate SD Upscale**. **Hires fix** is enabled by default. **Refiner** is connected and can be enabled in the panel. Connect and enable **ADetailer** or **Ultimate SD Upscale** to use them.

Use **Output Node** to choose an output when the workflow has several. The panel keeps your choice when reopened in the same workflow. Each editable checkbox controls the corresponding node switch, including on regular ComfyUI runs that use that path. Save the workflow to keep your changes.

The panel indicates whether stages are in use and identifies missing nodes, connections or models. Directly connected **Dynamic Prompts** are controlled in the graph. Connect separate Prompt Stage switches to control the positive and negative branches individually in the panel.

**Sampling Steps · 1–150** controls the single KSampler used for base generation. The default is 35. **FreeU V2 · Base Generation** in the panel shares the setting of the graph switch next to **ADetailer**. It starts off and applies FreeU for the entire base sampling pass when enabled. A change takes effect the next time you queue a generation job.

| Feature | Setup |
| --- | --- |
| Hires fix | The supplied workflow scales the image, encodes it with a tiled VAE, resamples it, and decodes it with a tiled VAE. Resampling starts at **10 steps** and **0.10 denoise**. Adjust the steps and denoise in the Hires sampler and the resolution in the upscale node. |
| Refiner | The example reuses the base checkpoint for resampling. To use a dedicated SDXL Refiner, connect the `MODEL`, `CLIP`, and `VAE` outputs of a separate **Checkpoint Loader** to the Refiner sampler, text encoder, and VAE nodes, respectively. |
| ADetailer | Feed the image connected to the Image Stage’s `on_false` input into the first Detailer as well. Connect multiple Detailers in the order they should run, then connect the last `IMAGE` output to `on_true`. To toggle each Detailer separately, add an Image Stage for each one and set its `enabled` value. Set the detection model and processing resolution in the Detailer node. |
| FreeU V2 | The example has separate Model Stages for the base sampler and the Hires sampler. Each switches between the original model and the FreeU model. **FreeU V2 · Post-Processing** controls the connected post-processing path. |
| Dynamic Prompts | Connect the **Random Prompts** node’s `STRING` output to the corresponding Prompt Stage’s `on_true` input and use a fixed numeric seed. Set `on_false` to the text to use when the stage is off. Send the stage output to the text encoders used for post-processing. Use the corresponding node or panel switch to enable each connected branch. Visual Finisher can reuse an expanded prompt saved in the selected PNG when the node, template, and seed match. Otherwise, it uses the current template and seed. |
| Ultimate SD Upscale | Connect the `IMAGE` output of **Ultimate SD Upscale** or **No Upscale** to the corresponding Image Stage’s `on_true` input. Configure the other inputs and tiling in that node. |

Visual Finisher detects the available nodes after you install the optional extensions and restart ComfyUI.

- [ComfyUI Impact Pack](https://github.com/ltdrdata/ComfyUI-Impact-Pack)
- [ComfyUI Impact Subpack](https://github.com/ltdrdata/ComfyUI-Impact-Subpack)
- [Dynamic Prompts](https://github.com/adieyal/comfyui-dynamicprompts)
- [Ultimate SD Upscale](https://github.com/ssitu/ComfyUI_UltimateSDUpscale)

## Folder selection

Open ComfyUI locally on the computer where it runs to use the system folder picker. On Windows, this works with the system folder dialog. On Linux, a desktop session with Python Tk is required for folder selection. Images from folders outside the ComfyUI output directory are shown in the Visual Finisher panel. Folders already configured through `RESTORE_STUDIO_IMAGE_ROOTS` remain available under **Configured folders**.

## Terminal progress

Visual Finisher shows its progress bars in an interactive terminal at ComfyUI log levels `INFO` (the default), `DETAIL`, or `DEBUG`. Starting ComfyUI with `--verbose WARNING` hides the Finisher’s routine progress and completion messages and its terminal bars. The panel continues to show progress.
The ComfyUI terminal shows completed runs out of the requested batch count for generation started from Visual Finisher. Post-processing has its own updating line with estimated overall progress, stage and elapsed time. It reports 100% after ComfyUI confirms successful completion. A final line reports completion, cancellation or failure. The built-in ComfyUI sampler may also show its own step counter.

Visual Finisher's progress and completion lines contain no prompt text. For generation and post-processing started from the Visual Finisher panel, the standard Random Prompts prompt-body message is suppressed and the warning shown when a template produces no prompt omits the template text. Other node packs control their own output.

## Live preview

- **Live Preview** opens in the upper-left corner of the selected image at 20% of its displayed width and height. Both the full-image and ADetailer previews display the frames received from ComfyUI, up to **1024 px** on the longest side. The actual pixel dimensions appear on each preview as it plays.
- By default, a clean SDXL setup can display ComfyUI’s approximate preview. For sharper previews, place `taesdxl_decoder.pth` in `ComfyUI/models/vae_approx`. To raise the preview frame limit, add `--preview-size 1024` to your launch options and restart ComfyUI. [TAESDXL decoder](https://github.com/madebyollin/taesd)
- With **Live Preview** and **ADetailer** enabled, you can position the ADetailer window before processing. Use the **ADetailer Window Size** slider to select **Small 25%**, **Medium 50%** (default), or **Large 100%** of the displayed image. Drag the title bar to move the window and the bottom-right corner to resize it freely. The browser remembers the window position and size. Set the actual processing resolution in the Detailer node.
- A preview appears when the active node sends an intermediate image. The stage progress bar follows the reported sampling steps. Overall progress is estimated from the stages.
- Result PNGs preserve the source PNG’s text metadata and include separate fields for the post-processing prompt and workflow information.

## Editions

| | Standard Edition | Enterprise & Research Edition |
| --- | --- | --- |
| Audience | ComfyUI users | Companies, research institutions, and studios |
| Scale | Restore up to 20,000 saved images at a time | Design target of managing records for up to 20 billion images |
| Status | v2.05 | Design stage |
| Availability | GitHub Releases or git clone | Deployment and technical consulting inquiries |

The Enterprise & Research Edition is designed separately for teams that need to find and review results in large image collections.

## License

Copyright (C) 2026 Taesoo Hong

The Standard Edition is licensed under the [GNU Affero General Public License v3.0 (AGPL-3.0)](LICENSE). For commercial licensing inquiries, contact `for999dev@gmail.com`.
