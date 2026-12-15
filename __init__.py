"""Visual Finisher custom nodes and gallery routes for a local ComfyUI server."""

import asyncio
import base64
import heapq
import io
import json
import logging
import os
import shutil
import subprocess
import sys
import tempfile
from ipaddress import ip_address
from pathlib import Path, PurePosixPath
from threading import Lock
from time import monotonic
from urllib.parse import urlsplit
from uuid import UUID, uuid4

from . import style_library

import folder_paths
from aiohttp import web
from PIL import Image, ImageOps, PngImagePlugin
from server import PromptServer

def _panel_directory(root):
    """Only the current panel may be discovered, even over a hash-named test ZIP."""
    source = root / "web"
    # Normal installs serve the checkout directly. No staging or writes.
    if not any(source.rglob("studio-????????.js")):
        return "./web", None
    # ComfyUI enumerates every JS in WEB_DIRECTORY recursively. Leave old
    # installations untouched and expose only the two current assets for this
    # process. Keep the directory alive for the lifetime of the module.
    try:
        scratch = tempfile.TemporaryDirectory(prefix="visual-finisher-")
        try:
            for name in ("studio.js", "studio.css"):
                shutil.copyfile(source / name, Path(scratch.name) / name)
        except OSError:
            scratch.cleanup()
            raise
        return str(Path(scratch.name).resolve()), scratch
    except OSError:
        logging.getLogger(__name__).exception(
            "Visual Finisher: cannot isolate legacy scripts. Back up the old installation "
            "outside custom_nodes, install one complete Visual-Finisher folder and restart."
        )
        return None, None


WEB_DIRECTORY, _panel_assets = _panel_directory(Path(__file__).resolve().parent)
ROUTE = "/restore-studio/v04"
SERVER_SESSION = uuid4().hex
MAX_RESTORE_COUNT = 20_000
FORMATS = {".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp"}
GROUPS = ("hires", "refiner", "detailer", "freeu", "dynamic", "ultimate")
TEMP_FOLDER = "restore_studio_v04"
MISSING_RESULTS_FOLDER = "The results folder is missing. Create it again in Visual Finisher."
routes = PromptServer.instance.routes

# Never expose the repository or register another panel script under WEB_DIRECTORY.
_LANGUAGE_ASSETS = frozenset({
    "connect.mjs", "port.mjs", "buttons.mjs", "catalog.json",
    *(f"{group}/{file}.mjs" for group in ("basic", "extra") for file in ("frame", "engine")),
})

@routes.get(ROUTE + "/i18n/{asset:.+}")
async def language_asset(request):
    name = request.match_info["asset"]
    if name not in _LANGUAGE_ASSETS:
        parts = name.split("/")
        if (len(parts) not in (4, 5) or parts[0] not in ("basic","extra") or parts[1] != "packs"
                or not parts[2].isascii() or not parts[2].replace("-", "").isalnum()
                or not (parts[3:] == ["ui.json"] or
                        (len(parts) == 5 and parts[3] == "help" and parts[4].endswith(".txt")
                         and parts[4][:-4].isascii() and parts[4][:-4].replace("-", "").replace("_", "").replace(".", "").isalnum()))):
            raise web.HTTPNotFound()
    path = Path(__file__).resolve().parent / "i18n" / name
    try:
        if path.resolve(strict=True) != path or not path.is_file():
            raise web.HTTPNotFound()
        data = await asyncio.to_thread(path.read_bytes)
    except (OSError, RuntimeError):
        raise web.HTTPNotFound()
    mime = {".json": "application/json", ".mjs":"text/javascript", ".txt":"text/plain"}
    return web.Response(body=data, content_type=mime[path.suffix], charset="utf-8",
                        headers={"Cache-Control":"no-store", "X-Content-Type-Options":"nosniff"})

PICKER_LOCK = Lock()
LOGGER = logging.getLogger(__name__)

TERMINAL_STAGES = {
    "RestoreStudioSource": "Loading image",
    "KSampler": "Sampling",
    "KSamplerAdvanced": "Sampling",
    "SamplerCustom": "Sampling",
    "SamplerCustomAdvanced": "Sampling",
    "VAEDecode": "Decoding",
    "VAEDecodeTiled": "Decoding",
    "RestoreStudioTemporaryResult": "Saving result",
}
ACTIVE_TERMINAL_JOBS = {}
GENERATION_RUNS = {}
GENERATION_PROMPTS = {}
GENERATION_MARKER = "visual_finisher_generation"


class PromptBodyFilter(logging.Filter):
    """Remove the Random Prompts text only while a Visual Finisher job runs."""

    def filter(self, record):
        if record.msg not in ("Random prompt: %s", "Template produced no prompt: %r"):
            return True
        server = PromptServer.instance
        prompt_id = getattr(server, "last_prompt_id", None)
        client_id = getattr(server, "client_id", None)
        managed_client = GENERATION_PROMPTS.get(prompt_id)
        if client_id not in ACTIVE_TERMINAL_JOBS and not (
            managed_client is not None and managed_client == client_id
        ):
            return True
        if record.msg == "Random prompt: %s":
            return False
        if record.msg == "Template produced no prompt: %r":
            record.msg, record.args = "Template produced no prompt", ()
        return True


PROMPT_BODY_FILTER = PromptBodyFilter()


def protect_prompt_output():
    import nodes

    random = nodes.NODE_CLASS_MAPPINGS.get("DPRandomGenerator")
    if random is not None:
        logging.getLogger(random.__module__).addFilter(PROMPT_BODY_FILTER)


def terminal_progress(prompt_id, count):
    try:
        from comfy_execution.progress import get_progress_state
    except ImportError:
        return 0, "Processing"

    state = get_progress_state()
    if state.prompt_id != prompt_id:
        return 0, "Preparing"
    entries = tuple(state.nodes.copy().items())
    completed = sum(item["state"].value == "finished" for _, item in entries)
    current = next(((node_id, item) for node_id, item in reversed(entries)
                    if item["state"].value == "running"), None)
    if not current:
        return min(99, completed * 100 // count), "Processing"
    node_id, item = current
    kind = state.dynprompt.get_node(node_id).get("class_type") if state.dynprompt.has_node(node_id) else ""
    fraction = max(0, min(1, item["value"] / item["max"])) if item["max"] > 0 else 0
    percent = 99 if kind == "RestoreStudioTemporaryResult" else min(99, int((completed + fraction) * 100 / count))
    return percent, TERMINAL_STAGES.get(kind, "Processing")


def console_progress_enabled():
    try:
        from comfy.cli_args import args, get_console_log_level
    except ImportError:
        return LOGGER.isEnabledFor(logging.INFO)
    return get_console_log_level(args.verbose) in ("DEBUG", "DETAIL", "INFO")


def terminal_outcome(history):
    status = history.get("status") or {}
    if any(message[0] == "execution_interrupted" for message in status.get("messages", ())):
        return "Stopped"
    return "Complete" if status.get("status_str") == "success" else "Failed"


async def monitor_terminal_job(server, token, prompt_id, count):
    from tqdm import tqdm

    queue = server.prompt_queue
    get_queue = getattr(queue, "get_current_queue_volatile", None) or queue.get_current_queue
    started = monotonic()
    deadline = started + 30
    seen = False
    missing = 0
    percent = 0
    bar = None
    outcome = None
    try:
        while True:
            running, pending = get_queue()
            executing = next((entry for entry in running if entry[3].get("client_id") == token), None)
            item = executing or next((entry for entry in pending if entry[3].get("client_id") == token), None)
            if item:
                prompt_id = item[1]
                seen = True
                missing = 0
            history = None if item else queue.get_history(prompt_id=prompt_id).get(prompt_id)
            if history:
                outcome = terminal_outcome(history)
                if outcome == "Complete":
                    percent = 100
                break
            if executing:
                if bar is None and console_progress_enabled():
                    bar = tqdm(total=100, file=sys.stderr, disable=None, leave=False, position=1, dynamic_ncols=True,
                               bar_format="[Visual Finisher] {percentage:3.0f}%|{bar}| [{desc} · {elapsed}]")
                value, label = terminal_progress(prompt_id, count)
                percent = max(percent, value)
                if bar is not None:
                    bar.n = percent
                    bar.set_description_str(label)
            elif not item:
                missing += 1
                if (seen and missing >= 2) or (not seen and monotonic() >= deadline):
                    outcome = "Stopped" if seen else None
                    break
            await asyncio.sleep(0.5)
    finally:
        if bar is not None:
            bar.close()
        if outcome:
            LOGGER.info("[Visual Finisher] %s · %d%% · %.1fs", outcome, percent, monotonic() - started)


class GenerationRun:
    def __init__(self, total):
        self.total = total
        self.submitted = 0
        self.pending = {}
        self.outcomes = {"Complete": 0, "Stopped": 0, "Failed": 0}
        self.last_submission = monotonic()
        self.sealed = False

    def progress(self):
        complete = self.outcomes["Complete"]
        return f"{complete}/{self.total} complete", complete * 100 // self.total


async def monitor_generation(server, batch_id, run):
    from tqdm import tqdm

    queue = server.prompt_queue
    get_queue = getattr(queue, "get_current_queue_volatile", None) or queue.get_current_queue
    started = monotonic()
    bar = None
    last_label = None
    try:
        if console_progress_enabled() and sys.stderr.isatty():
            bar = tqdm(total=run.total, file=sys.stderr, leave=False, position=1, dynamic_ncols=True,
                       bar_format="[Visual Finisher] Generation {percentage:3.0f}%|{bar}| [{desc} · {elapsed}]")
        while True:
            running, pending = get_queue()
            queued = {entry[1] for entry in (*running, *pending)}
            idle = monotonic() - run.last_submission
            for prompt_id, accepted in tuple(run.pending.items()):
                if prompt_id in queued:
                    run.pending[prompt_id] = True
                    continue
                history = queue.get_history(prompt_id=prompt_id).get(prompt_id)
                if history:
                    run.outcomes[terminal_outcome(history)] += 1
                elif accepted:
                    run.outcomes["Stopped"] += 1
                elif not (run.sealed or idle >= 30):
                    continue
                del run.pending[prompt_id]
                GENERATION_PROMPTS.pop(prompt_id, None)

            finished = not run.pending and (run.sealed or idle >= 30)
            label, percent = run.progress()
            if finished:
                break
            if label != last_label:
                if bar is None:
                    LOGGER.info("[Visual Finisher] Generation · %s · %d%%", label, percent)
                else:
                    bar.n = run.outcomes["Complete"]
                    bar.set_description_str(label)
                last_label = label
            await asyncio.sleep(0.5)

        failed = run.outcomes["Failed"]
        stopped = run.outcomes["Stopped"]
        missing = run.total - sum(run.outcomes.values())
        detail = [f"{amount} {name}" for amount, name in ((failed, "failed"), (stopped, "stopped"), (missing, "not queued")) if amount]
        outcome = "Generation complete" if percent == 100 else "Generation ended"
        if bar is not None:
            bar.close()
            bar = None
        LOGGER.info("[Visual Finisher] %s", " · ".join([outcome, label, f"{percent}%", *detail, f"{monotonic() - started:.1f}s"]))
    except asyncio.CancelledError:
        raise
    except Exception:
        LOGGER.warning("[Visual Finisher] Generation terminal progress unavailable.")
    finally:
        if bar is not None:
            bar.close()
        for prompt_id in run.pending:
            GENERATION_PROMPTS.pop(prompt_id, None)
        GENERATION_RUNS.pop(batch_id, None)


def canonical_uuid(value):
    if not isinstance(value, str) or len(value) != 36:
        return False
    try:
        return str(UUID(value)) == value
    except ValueError:
        return False


def track_generation(payload, marker):
    if not isinstance(marker, dict):
        return
    batch_id, total = marker.get("id"), marker.get("count")
    prompt_id = payload.get("prompt_id") or str(uuid4())
    client_id = payload.get("client_id")
    if (not canonical_uuid(batch_id) or not canonical_uuid(prompt_id) or type(total) is not int or total < 1
            or not isinstance(client_id, str) or not isinstance(payload.get("prompt"), dict)
            or prompt_id in GENERATION_PROMPTS):
        return
    run = GENERATION_RUNS.get(batch_id)
    if run is None:
        protect_prompt_output()
        run = GENERATION_RUNS[batch_id] = GenerationRun(total)
        asyncio.get_running_loop().create_task(monitor_generation(PromptServer.instance, batch_id, run))
    if run.sealed or run.total != total or run.submitted >= total:
        return
    payload["prompt_id"] = prompt_id
    GENERATION_PROMPTS[prompt_id] = client_id
    run.pending[prompt_id] = False
    run.submitted += 1
    run.last_submission = monotonic()


@routes.post(ROUTE + "/generation-submitted")
async def generation_submitted(request):
    try:
        data = await request.json()
    except ValueError:
        raise web.HTTPBadRequest(text="Expected a generation batch.")
    if not isinstance(data, dict) or not canonical_uuid(data.get("id")) or not isinstance(data.get("accepted"), list):
        raise web.HTTPBadRequest(text="Expected a generation batch.")
    run = GENERATION_RUNS.get(data["id"])
    if run and not run.sealed:
        accepted = {prompt_id for prompt_id in data["accepted"] if canonical_uuid(prompt_id)}
        for prompt_id in run.pending.keys() & accepted:
            run.pending[prompt_id] = True
        run.sealed = True
    return web.json_response({"registered": run.submitted if run else 0})


def bypass_disabled_detailers(prompt):
    """Detach inactive optional inputs before Comfy validates detector choices.
    Only modify the submitted API graph, never the saved workflow or other uses.
    """
    if not isinstance(prompt, dict):
        return
    for item in prompt.values():
        if not isinstance(item, dict):
            continue
        kind = item.get("class_type")
        inputs = item.get("inputs")
        if not isinstance(inputs, dict) or inputs.get("enabled") is not False:
            continue
        if kind == "RestoreStudioDetailSwitch" or (
            kind == "RestoreStudioImageStage" and inputs.get("stage") == "detailer"
            and isinstance(inputs.get("on_true"), list) and len(inputs["on_true"]) == 2
            and isinstance(inputs["on_true"][0], str)
            and isinstance(prompt.get(inputs["on_true"][0]), dict)
            and prompt[inputs["on_true"][0]].get("class_type") == "RestoreStudioDetailSwitch"
        ):
            inputs.pop("on_true", None)
            if kind == "RestoreStudioDetailSwitch":
                inputs.pop("mask", None)


def guard_missing_packages(prompt, registry):
    """Handle legacy submissions before Comfy validates every class in a prompt.

    Only cut the optional input of a VF switch with a valid off route. Never
    prune a shared provider, an independent output, or a user's raw graph.
    """
    if not isinstance(prompt, dict) or not isinstance(registry, dict):
        return

    def source(link):
        if isinstance(link, list) and len(link) == 2 and isinstance(link[0], str) and isinstance(link[1], int):
            return link[0]
        return None

    def kind(key):
        item = prompt.get(key)
        return item.get("class_type") if isinstance(item, dict) else None

    def fields(key):
        item = prompt.get(key)
        return item["inputs"] if isinstance(item, dict) and isinstance(item.get("inputs"), dict) else {}

    candidates = set()
    for key in prompt:
        gate, values = kind(key), fields(key)
        optional = source(values.get("on_true"))
        node_type = kind(optional)
        if not isinstance(values.get("enabled"), bool):
            continue
        if gate == "RestoreStudioTextStage" and values.get("stage") == "dynamic":
            if node_type != "DPRandomGenerator" or node_type in registry:
                continue
            fallback = values.get("on_false")
            if not isinstance(fallback, str) and source(fallback) not in prompt:
                continue
        elif gate == "RestoreStudioDetailSwitch" or (
            gate == "RestoreStudioImageStage" and values.get("stage") == "detailer"
        ):
            if node_type != "FaceDetailer" or source(values.get("on_false")) not in prompt:
                continue
            detector = source(fields(optional).get("bbox_detector"))
            provider = kind(detector) == "UltralyticsDetectorProvider"
            if node_type in registry and (not provider or "UltralyticsDetectorProvider" in registry):
                continue
            if provider:
                candidates.add(detector)
            if source(values.get("mask")) == optional:
                values.pop("mask", None)
        else:
            continue
        values["enabled"] = False
        values.pop("on_true", None)
        candidates.add(optional)

    # A face may reference a detector. Follow all links from outside the
    # removal set before discarding either, including links from other outputs.
    if not candidates:
        return
    todo = list(prompt.keys() - candidates)
    while todo:
        for link in fields(todo.pop()).values():
            ref = source(link)
            if ref in candidates:
                candidates.remove(ref)
                todo.append(ref)
    for key in candidates:
        del prompt[key]


def track_terminal_job(payload):
    guard_missing_packages(payload.get("prompt"), getattr(sys.modules.get("nodes"), "NODE_CLASS_MAPPINGS", None))
    bypass_disabled_detailers(payload.get("prompt"))
    marker = payload.pop(GENERATION_MARKER, None)
    extra_data = payload.get("extra_data")
    pnginfo = extra_data.get("extra_pnginfo") if isinstance(extra_data, dict) else None
    workflow = pnginfo.get("workflow") if isinstance(pnginfo, dict) else None
    extra = workflow.get("extra") if isinstance(workflow, dict) else None
    if isinstance(extra, dict):
        marker = extra.pop(GENERATION_MARKER, None) or marker
    track_generation(payload, marker)
    prompt = payload.get("prompt")
    token = payload.get("client_id")
    if not isinstance(prompt, dict) or not isinstance(token, str) or token in ACTIVE_TERMINAL_JOBS:
        return payload
    managed = any(isinstance(node, dict) and node.get("class_type") == "RestoreStudioTemporaryResult"
                  and isinstance(node.get("inputs"), dict) and node["inputs"].get("job") == token
                  for node in prompt.values())
    if managed:
        protect_prompt_output()
        task = asyncio.get_running_loop().create_task(
            monitor_terminal_job(PromptServer.instance, token, payload.get("prompt_id") or token, max(1, len(prompt))))
        ACTIVE_TERMINAL_JOBS[token] = task
        task.add_done_callback(lambda future: terminal_job_done(token, future))
    return payload


def terminal_job_done(token, task):
    ACTIVE_TERMINAL_JOBS.pop(token, None)
    if not task.cancelled() and task.exception():
        LOGGER.warning("[Visual Finisher] Terminal progress unavailable.")


if hasattr(PromptServer.instance, "add_on_prompt_handler"):
    PromptServer.instance.add_on_prompt_handler(track_terminal_job)

# Windows portable Python can ship without Tk. Use the Windows folder dialog instead.
WINDOWS_FOLDER_PICKER = r"""
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$owner = New-Object Windows.Forms.Form
$owner.StartPosition = 'CenterScreen'
$owner.Size = [Drawing.Size]::new(1, 1)
$owner.Opacity = 0
$owner.ShowInTaskbar = $false
$owner.TopMost = $true
$picker = New-Object Windows.Forms.FolderBrowserDialog
try {
    $picker.Description = $env:VF_PICKER_TITLE
    $picker.ShowNewFolderButton = $true
    $picker.SelectedPath = $env:VF_PICKER_START
    $owner.Show()
    $owner.Activate()
    if ($picker.ShowDialog($owner) -eq [Windows.Forms.DialogResult]::OK) {
        [Console]::Write([Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($picker.SelectedPath)))
    }
} finally {
    $picker.Dispose()
    $owner.Dispose()
}
"""

TK_FOLDER_PICKER = """
import os
import tkinter as tk
from tkinter import filedialog
root = tk.Tk()
root.withdraw()
root.attributes('-topmost', True)
try:
    print(filedialog.askdirectory(parent=root, title=os.environ['VF_PICKER_TITLE'],
                                  initialdir=os.environ['VF_PICKER_START'], mustexist=False))
finally:
    root.destroy()
"""


def selected_folders():
    path = Path(folder_paths.get_user_directory()) / "visual_finisher_folders.json"
    try:
        return path, json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return path, {}


def remember_folder(kind, path):
    config, entries = selected_folders()
    for key, entry in entries.items():
        if entry["kind"] == kind and Path(entry["path"]) == path:
            return key
    key = f"vf-{kind}-{uuid4().hex}"
    entries[key] = {"kind": kind, "path": str(path)}
    config.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=config.parent, delete=False) as temp:
        temporary_path = Path(temp.name)
        json.dump(entries, temp, ensure_ascii=False)
    try:
        temporary_path.replace(config)
    finally:
        temporary_path.unlink(missing_ok=True)
    return key


# Use a native dialog for the user's own directory, including Windows portable
# installations without Tk. The fixed directory never goes through this picker.
WINDOWS_STYLE_SAVE = r"""
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
$owner = New-Object Windows.Forms.Form
$owner.Opacity = 0
$owner.ShowInTaskbar = $false
$owner.TopMost = $true
$picker = New-Object Windows.Forms.SaveFileDialog
try {
    $picker.Title = $env:VF_PICKER_TITLE
    $picker.InitialDirectory = $env:VF_PICKER_START
    $picker.FileName = $env:VF_PICKER_NAME
    if ($env:VF_PICKER_NAME.EndsWith('.txt')) {
        $picker.Filter = 'Text (*.txt)|*.txt'
        $picker.DefaultExt = 'txt'
    } else {
        $picker.Filter = 'JSON (*.json)|*.json'
        $picker.DefaultExt = 'json'
    }
    $picker.AddExtension = $true
    $picker.RestoreDirectory = $true
    $picker.OverwritePrompt = $false
    $owner.Show()
    $owner.Activate()
    if ($picker.ShowDialog($owner) -eq [Windows.Forms.DialogResult]::OK) {
        [Console]::Write([Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($picker.FileName)))
    }
} finally {
    $picker.Dispose()
    $owner.Dispose()
}
"""

TK_STYLE_SAVE = """
import os
import tkinter as tk
from tkinter import filedialog
root = tk.Tk()
root.withdraw()
root.attributes('-topmost', True)
try:
    ext = 'txt' if os.environ['VF_PICKER_NAME'].endswith('.txt') else 'json'
    print(filedialog.asksaveasfilename(parent=root, title=os.environ['VF_PICKER_TITLE'],
        initialdir=os.environ['VF_PICKER_START'], initialfile=os.environ['VF_PICKER_NAME'],
        defaultextension='.'+ext, filetypes=[(ext.upper(), '*.'+ext)], confirmoverwrite=False))
finally:
    root.destroy()
"""


def choose_directory(title, start, suggested=None):
    env = {**os.environ, "VF_PICKER_TITLE": title, "VF_PICKER_START": str(start)}
    if suggested:
        env["VF_PICKER_NAME"] = suggested
    if os.name == "nt":
        powershell = Path(os.environ.get("SystemRoot", "C:/Windows")) / "System32/WindowsPowerShell/v1.0/powershell.exe"
        script = base64.b64encode((WINDOWS_STYLE_SAVE if suggested else WINDOWS_FOLDER_PICKER).encode("utf-16le")).decode("ascii")
        command = [str(powershell), "-NoLogo", "-NoProfile", "-NonInteractive", "-STA", "-EncodedCommand", script]
    elif sys.platform == "darwin" and suggested:
        command = ["/usr/bin/osascript", "-e", "on run argv",
                   "-e", "return POSIX path of (choose file name with prompt (item 1 of argv) default location (POSIX file (item 2 of argv)) default name (item 3 of argv))",
                   "-e", "end run", title, str(start), suggested]
    elif sys.platform == "darwin":
        command = ["/usr/bin/osascript", "-e", "on run argv",
                   "-e", "return POSIX path of (choose folder with prompt (item 1 of argv) default location (POSIX file (item 2 of argv)))",
                   "-e", "end run", title, str(start)]
    else:
        command = [sys.executable, "-X", "utf8", "-c", TK_STYLE_SAVE if suggested else TK_FOLDER_PICKER]
    try:
        result = subprocess.run(command, capture_output=True, env=env, timeout=300, check=False,
                                creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
    except subprocess.TimeoutExpired as error:
        raise OSError("The folder chooser timed out. Try choosing a folder again.") from error
    if sys.platform == "darwin" and result.returncode and b"(-128)" in result.stderr:
        return None
    if result.returncode:
        raise OSError("The local folder chooser could not open on the ComfyUI computer.")
    value = result.stdout.strip()
    if not value:
        return None
    chosen = Path((base64.b64decode(value) if os.name == "nt" else value).decode("utf-8"))
    return chosen if suggested else chosen.resolve(strict=True)


def local_folder_request(request):
    try:
        client = ip_address(request.remote or "")
        host = urlsplit(f"//{request.host}").hostname
        local_peer = client.is_loopback or bool(getattr(client, "ipv4_mapped", None) and client.ipv4_mapped.is_loopback)
        local_host = host == "localhost" or ip_address(host or "").is_loopback
        origin = request.headers.get("Origin")
        return local_peer and local_host and (not origin or urlsplit(origin).netloc == request.host)
    except ValueError:
        return False


def choose_and_register_folder(kind, previous):
    if not PICKER_LOCK.acquire(blocking=False):
        raise ValueError("A folder chooser is already open on the ComfyUI computer.")
    try:
        output = Path(folder_paths.get_output_directory()).resolve()
        _, entries = selected_folders()
        entry = entries.get(previous, {}) if isinstance(previous, str) else {}
        start = Path(entry["path"]) if entry.get("kind") == kind else output
        if not start.is_dir():
            start = output if output.is_dir() else Path.home()
        title = "Choose the results folder" if kind == "results" else "Choose the source images folder"
        path = choose_directory(title, start)
        if path is None:
            return {"cancelled": True}
        if not path.is_dir():
            raise ValueError("Choose a folder.")
        if kind == "results" and path.is_relative_to(Path(folder_paths.get_temp_directory()).resolve()):
            raise ValueError("Choose a results folder outside the ComfyUI temporary directory.")
        return {"folder": remember_folder(kind, path), "path": str(path)}
    finally:
        PICKER_LOCK.release()



def gallery_roots():
    roots = {"output": Path(folder_paths.get_output_directory()).resolve()}
    configured = os.environ.get("RESTORE_STUDIO_IMAGE_ROOTS", "")
    for index, entry in enumerate(configured.split(os.pathsep)):
        if entry and Path(entry).is_absolute() and Path(entry).is_dir():
            roots[f"folder-{index + 1}"] = Path(entry).resolve()
    return roots


def source_root(key):
    if not key.startswith("vf-source-"):
        return gallery_roots().get(key)
    _, entries = selected_folders()
    entry = entries.get(key)
    if entry and entry["kind"] == "source":
        folder = Path(entry["path"])
        if folder.is_dir() and folder.resolve() == folder:
            return folder
    return None


def relative_parts(value):
    if not isinstance(value, str) or any(c in value for c in ("\\", ":", "\0")):
        raise ValueError("Invalid relative path")
    parts = PurePosixPath(value).parts
    if value.startswith("/") or ".." in parts:
        raise ValueError("Path must stay inside the selected folder")
    return parts


def inside(root, relative):
    result = root
    for part in relative_parts(relative):
        result = result / part
        if result.is_symlink():
            raise ValueError("Symbolic links are not followed")
    result = result.resolve()
    if not result.is_relative_to(root):
        raise ValueError("Path must stay inside the selected folder")
    return result


def results_folder_path(value):
    if not isinstance(value, str):
        raise ValueError("Enter a folder name inside the ComfyUI output directory.")
    if value.startswith("vf-results-"):
        _, entries = selected_folders()
        entry = entries.get(value)
        if not entry or entry["kind"] != "results":
            raise ValueError("Select the results folder again in Visual Finisher.")
        folder = Path(entry["path"])
        if folder.resolve() != folder or folder.is_relative_to(Path(folder_paths.get_temp_directory()).resolve()):
            raise ValueError("Select the results folder again in Visual Finisher.")
        return folder, value, folder
    normalized = value.strip().replace("\\", "/")
    parts = relative_parts(normalized)
    reserved = {"CON", "PRN", "AUX", "NUL"}
    reserved.update(f"{prefix}{number}" for prefix in ("COM", "LPT") for number in range(1, 10))
    if not parts or any(
        part.endswith((".", " ")) or any(c in '<>"|?*' or ord(c) < 32 for c in part)
        or part.split(".", 1)[0].upper() in reserved
        for part in parts
    ):
        raise ValueError("Enter a valid folder name inside the ComfyUI output directory.")
    root = Path(folder_paths.get_output_directory()).resolve()
    relative = "/".join(parts)
    folder = inside(root, relative)
    if folder == root or folder.is_relative_to(Path(folder_paths.get_temp_directory()).resolve()):
        raise ValueError("Choose a dedicated folder outside the ComfyUI temporary directory.")
    return root, relative, folder


def resolve_image(reference):
    if not isinstance(reference, dict):
        raise ValueError("Invalid image reference")
    location = reference.get("type")
    if location == "temp":
        root = Path(folder_paths.get_temp_directory()).resolve()
    elif location == "input":
        root = Path(folder_paths.get_input_directory()).resolve()
    else:
        key = reference.get("root") if location == "studio" else location
        if location == "studio" and isinstance(key, str) and key.startswith("vf-results-"):
            root, _, _ = results_folder_path(key)
        else:
            root = source_root(key) if isinstance(key, str) else None
        if root is None or (location != "output" and location != "studio"):
            raise ValueError("Unknown image folder")
    name = reference.get("filename")
    if not isinstance(name, str) or not name or relative_parts(name) != (name,):
        raise ValueError("Invalid filename")
    folder = reference.get("subfolder", "")
    path = inside(root, folder) / name
    if path.is_symlink() or not path.is_file() or path.suffix.lower() not in FORMATS:
        raise ValueError("Image is missing or unsupported")
    return path


def readable_image(path):
    if path.is_symlink():
        return False
    with path.open("rb") as image:
        header = image.read(12)
    return (
        header.startswith(b"\x89PNG\r\n\x1a\n")
        or header.startswith(b"\xff\xd8\xff")
        or (header[:4] == b"RIFF" and header[8:] == b"WEBP")
    )


def scan(root, folder, recursive, count):
    start = inside(root, folder)
    if not start.is_dir():
        raise ValueError("Image folder does not exist")

    def on_walk_error(error):
        if error.filename == os.fspath(start):
            raise error

    def candidates():
        for directory, dirs, files in os.walk(start, followlinks=False, onerror=on_walk_error):
            dirs[:] = [d for d in dirs if recursive and not (Path(directory) / d).is_symlink()]
            for name in files:
                path = Path(directory) / name
                if path.suffix.lower() not in FORMATS:
                    continue
                try:
                    if path.is_file() and readable_image(path):
                        yield path.stat().st_mtime_ns, path.relative_to(root).as_posix()
                except OSError:
                    continue

    return [
        (PurePosixPath(relative).name, PurePosixPath(relative).parent.as_posix())
        for _, relative in heapq.nlargest(count, candidates())
    ]


def reference_from_query(query):
    return {name: query.get(name, "") for name in ("type", "root", "filename", "subfolder")}


def stage_native_images(references, skip_unavailable=False):
    root = Path(folder_paths.get_temp_directory()).resolve()
    parent = inside(root, TEMP_FOLDER)
    parent.mkdir(parents=True, exist_ok=True)
    folder = Path(tempfile.mkdtemp(prefix="canvas-", dir=parent))
    subfolder = folder.relative_to(root).as_posix()
    try:
        files = []
        for index, reference in enumerate(references, 1):
            destination = None
            try:
                path = resolve_image(reference)
                filename = f"{index:03}{path.suffix.lower()}"
                destination = folder / filename
                shutil.copyfile(path, destination)
            except (FileNotFoundError, PermissionError, ValueError):
                if not skip_unavailable:
                    raise
                if destination is not None:
                    destination.unlink(missing_ok=True)
                files.append(None)
                continue
            files.append({"filename": filename, "subfolder": subfolder, "type": "temp"})
        if not any(files):
            folder.rmdir()
        return files
    except (OSError, ValueError):
        shutil.rmtree(folder)
        raise


@routes.post(ROUTE + "/native-images")
async def native_images(request):
    try:
        if request.content_type != "application/json":
            raise ValueError("Expected JSON image references.")
        data = await request.json()
        references = data.get("images") if isinstance(data, dict) else None
        if not isinstance(references, list) or not 1 <= len(references) <= 20 or any(
            not isinstance(item, dict) or item.get("type") != "studio" for item in references
        ):
            raise ValueError("Choose up to 20 Visual Finisher images.")
        images = await asyncio.to_thread(stage_native_images, references, data.get("skip_unavailable") is True)
        return web.json_response({"images": images})
    except (OSError, ValueError) as error:
        return web.json_response({"error": str(error)}, status=400)


@routes.get(ROUTE + "/roots")
async def list_roots(_request):
    return web.json_response({"roots": [
        {"id": key, "name": "ComfyUI / output" if key == "output" else (path.name or key)}
        for key, path in gallery_roots().items()
    ]})


@routes.post(ROUTE + "/choose-folder")
async def select_folder(request):
    if not local_folder_request(request):
        raise web.HTTPForbidden(text="Open ComfyUI on the computer where it runs to choose a local folder.")
    try:
        data = await request.json()
        if not isinstance(data, dict) or data.get("kind") not in ("source", "results"):
            raise ValueError("Unknown folder type.")
        return web.json_response(await asyncio.to_thread(choose_and_register_folder, data["kind"], data.get("previous")))
    except (OSError, ValueError) as error:
        return web.json_response({"error": str(error)}, status=400)


@routes.post(ROUTE + "/results-folder")
async def create_results_folder(request):
    try:
        data = await request.json()
        if not isinstance(data, dict):
            raise ValueError("Enter a folder name.")
        _, relative, folder = results_folder_path(data.get("folder"))
        await asyncio.to_thread(folder.mkdir, parents=True, exist_ok=True)
    except (OSError, ValueError) as error:
        return web.json_response({"error": str(error)}, status=400)
    return web.json_response({"folder": relative})



# This folder is outside WEB_DIRECTORY. Only static support resources are public.
@routes.get(ROUTE + "/support/{asset:.+}")
async def support_asset(request):
    name = request.match_info["asset"]
    root = Path(__file__).resolve().parent / "support" / "public"
    parts = name.split("/")
    if any(not part.isascii() or part.startswith(".") or
           not part.replace("-", "").replace("_", "").replace(".", "").isalnum() for part in parts):
        raise web.HTTPNotFound()
    path = root.joinpath(*parts)
    mime = {".mjs": "text/javascript", ".css": "text/css", ".json": "application/json",
            ".txt": "text/plain", ".wasm": "application/wasm", ".bin": "application/octet-stream"}
    try:
        if path.suffix not in mime or path.resolve(strict=True) != path or not path.is_file():
            raise web.HTTPNotFound()
    except (OSError, RuntimeError):
        raise web.HTTPNotFound()
    return web.FileResponse(path, headers={"Content-Type": mime[path.suffix], "Cache-Control": "no-store",
                                          "X-Content-Type-Options": "nosniff"})


@routes.post(ROUTE + "/support-memos")
async def memo_action(request):
    return await _local_library_action(request, memo=True)


@routes.post(ROUTE + "/style-library")
async def style_library_action(request):
    return await _local_library_action(request, memo=False)


async def _local_library_action(request, *, memo):
    # Native paths and prompt contents are private to this local ComfyUI profile.
    if not local_folder_request(request) or request.content_type != "application/json":
        raise web.HTTPForbidden()
    try:
        buf = bytearray()
        async for chunk in request.content.iter_chunked(65536):
            if len(buf) + len(chunk) > style_library.LIMIT:
                raise style_library.StyleError(436)
            buf.extend(chunk)
        data = json.loads(buf)
        if not isinstance(data, dict):
            raise style_library.StyleError(436)
        users = getattr(PromptServer.instance, "user_manager", None)
        base = Path(folder_paths.get_user_directory()).absolute()
        if users is not None:
            profile = users.get_request_user_filepath(request, None, create_dir=False)
        elif request.headers.get("comfy-user", "default") == "default":
            profile = base / "default"
        else:
            profile = None
        if not profile:
            raise style_library.StyleError(437)
        if memo:
            from .support import memos
            store = memos.Memos(base, profile)
        else:
            store = style_library.Library(base, profile)
        selected = suggested = None
        if data.get("action") == "userSave" or (not memo and data.get("action") == "choose"):
            if not PICKER_LOCK.acquire(blocking=False):
                raise style_library.StyleError(441)
            try:
                title = data.get("title")
                if not isinstance(title, str) or len(title)>96 or not title.isprintable():
                    title = "Visual Finisher"
                start = await asyncio.to_thread(store.start)
                if data["action"] == "userSave":
                    suggested = await asyncio.to_thread(memos.suggested_name if memo else style_library.next_file, start, True)
                selected = await asyncio.to_thread(choose_directory, "Visual Finisher · " + title, start, suggested)
            finally:
                PICKER_LOCK.release()
        result = await asyncio.to_thread(store.run, data, selected, suggested)
    except style_library.StyleError as exc:
        code = {436: 448, 437: 450}.get(exc.code, exc.code) if memo else exc.code
        result = {"problem": code}
    except ImportError:
        result = {"problem": 449}
    except (OSError, ValueError, KeyError, RuntimeError, RecursionError):
        result = {"problem": 441}
    return web.json_response(result, headers={"Cache-Control":"no-store"})


@routes.get(ROUTE + "/preview-options")
async def get_preview_options(_request):
    from comfy.cli_args import args

    return web.json_response({
        "session": SERVER_SESSION,
        "generation_terminal": hasattr(PromptServer.instance, "add_on_prompt_handler"),
        "max_size": getattr(args, "preview_size", 512),
        "taesdxl": any(name.startswith("taesdxl_decoder") for name in folder_paths.get_filename_list("vae_approx")),
    }, headers={"Cache-Control": "no-store"})


@routes.post(ROUTE + "/history-files")
async def history_files(request):
    try:
        files = await request.json()
        if not isinstance(files, list) or len(files) > 128:
            raise ValueError("Invalid history batch")
    except ValueError as error:
        return web.json_response({"error": str(error)}, status=400)

    def available():
        indices = []
        for index, file in enumerate(files):
            try:
                resolve_image(file)
            except (OSError, ValueError, RuntimeError):
                continue
            indices.append(index)
        return indices

    return web.json_response(await asyncio.to_thread(available))


@routes.get(ROUTE + "/images")
async def list_images(request):
    count = request.query.get("count", str(MAX_RESTORE_COUNT))
    try:
        count = int(count)
    except ValueError:
        count = 0
    if not 1 <= count <= MAX_RESTORE_COUNT:
        return web.json_response({"error": f"Count must be between 1 and {MAX_RESTORE_COUNT:,}"}, status=400)

    key = request.query.get("root", "output")
    try:
        root = source_root(key)
        if root is None:
            raise ValueError("Unknown image folder")
        results = await asyncio.to_thread(
            scan, root, request.query.get("folder", ""), request.query.get("recursive", "1") == "1", count
        )
    except (FileNotFoundError, NotADirectoryError, ValueError) as error:
        return web.json_response({"error": str(error), "code": "restore_folder"}, status=400)
    except OSError as error:
        return web.json_response({"error": str(error)}, status=500)

    def reference(name, folder):
        return {"filename": name, "subfolder": "" if folder == "." else folder,
                "type": "output" if key == "output" else "studio", "root": key}

    if request.query.get("progress") != "1":
        return web.json_response({"images": [reference(name, folder) for name, folder in results]})

    def available(batch):
        images = []
        for name, folder in batch:
            try:
                path = inside(root, folder) / name
                if path.is_file() and readable_image(path):
                    images.append(reference(name, folder))
            except (OSError, ValueError):
                continue
        return images

    response = web.StreamResponse(headers={
        "Content-Type": "application/x-ndjson",
        "Cache-Control": "no-store",
    })
    await response.prepare(request)
    for start in range(0, len(results), 128):
        images = await asyncio.to_thread(available, results[start:start + 128])
        if images:
            await response.write((json.dumps({"images": images}) + "\n").encode("utf-8"))
    await response.write(b'{"done":true}\n')
    return response


def thumbnail(path):
    with Image.open(path) as image:
        image.draft("RGB", (240, 240))
        image = ImageOps.exif_transpose(image)
        image.thumbnail((240, 240), Image.Resampling.LANCZOS)
        stream = io.BytesIO()
        image.convert("RGBA" if "A" in image.getbands() else "RGB").save(stream, "WEBP", quality=76)
        return stream.getvalue()


@routes.get(ROUTE + "/image")
async def view_image(request):
    try:
        path = await asyncio.to_thread(resolve_image, reference_from_query(request.query))
        if request.query.get("thumb") == "1":
            data = await asyncio.to_thread(thumbnail, path)
            return web.Response(body=data, content_type="image/webp", headers={"Cache-Control": "private, max-age=30"})
        return web.FileResponse(path, headers={
            "Content-Type": FORMATS[path.suffix.lower()],
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "private, no-cache",
        })
    except (OSError, ValueError, Image.DecompressionBombError):
        raise web.HTTPNotFound(text="Image is missing or unreadable")


def image_info(path):
    with Image.open(path) as image:
        return {"width": image.width, "height": image.height, "format": image.format,
                "metadata": dict(getattr(image, "text", {}))}


@routes.get(ROUTE + "/metadata")
async def metadata(request):
    try:
        path = await asyncio.to_thread(resolve_image, reference_from_query(request.query))
        result = await asyncio.to_thread(image_info, path)
        return web.json_response(result)
    except (OSError, ValueError, Image.DecompressionBombError):
        raise web.HTTPNotFound(text="Image is missing or unreadable")


class RestoreStudioAnchor:
    @classmethod
    def INPUT_TYPES(cls):
        return {"required": {"image": ("IMAGE",)}}

    RETURN_TYPES = ("IMAGE",)
    FUNCTION = "passthrough"
    CATEGORY = "Visual Finisher"

    def passthrough(self, image):
        return (image,)


class RestoreStudioSamplingSteps:
    @classmethod
    def INPUT_TYPES(cls):
        return {"required": {"steps": ("INT", {"default": 47, "min": 1, "max": 150})}}

    RETURN_TYPES = ("INT",)
    RETURN_NAMES = ("steps",)
    FUNCTION = "value"
    CATEGORY = "Visual Finisher"

    def value(self, steps):
        return (steps,)


class Stage:
    GROUPS = GROUPS

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "stage": (cls.GROUPS,),
                "enabled": ("BOOLEAN", {"default": False}),
                "on_false": (cls.RETURN_TYPES[0], {"lazy": True}),
            },
            "optional": {"on_true": (cls.RETURN_TYPES[0], {"lazy": True, "forceInput": True})},
        }

    FUNCTION = "select"
    CATEGORY = "Visual Finisher"

    def check_lazy_status(self, stage, enabled, on_false=None, on_true=None):
        if enabled:
            return ["on_true"] if on_true is None else []
        return ["on_false"] if on_false is None else []

    def select(self, stage, enabled, on_false=None, on_true=None):
        selected = on_true if enabled else on_false
        if selected is None:
            raise ValueError(f"Restore Studio: connect the {'enabled' if enabled else 'bypass'} path for {stage}")
        return (selected,)


class RestoreStudioImageStage(Stage):
    RETURN_TYPES = ("IMAGE",)
    GROUPS = ("hires", "refiner", "detailer", "ultimate")


class RestoreStudioModelStage(Stage):
    RETURN_TYPES = ("MODEL",)
    GROUPS = ("freeu",)


class RestoreStudioTextStage(Stage):
    RETURN_TYPES = ("STRING",)
    GROUPS = ("dynamic",)


class RestoreStudioDetailPrompt:
    @classmethod
    def INPUT_TYPES(cls):
        text = ("STRING", {"multiline": True, "default": "", "dynamicPrompts": False})
        return {"required": {"clip": ("CLIP",), "positive": ("CONDITIONING",),
                             "negative": ("CONDITIONING",), "positive_text": text, "negative_text": text}}

    RETURN_TYPES = ("CONDITIONING", "CONDITIONING")
    RETURN_NAMES = ("positive", "negative")
    FUNCTION = "encode"
    CATEGORY = "Visual Finisher"

    def encode(self, clip, positive, negative, positive_text, negative_text):
        def one(text, original):
            if not text.strip():
                return original
            return clip.encode_from_tokens_scheduled(clip.tokenize(text))
        return one(positive_text, positive), one(negative_text, negative)


class RestoreStudioDetailSwitch:
    @classmethod
    def INPUT_TYPES(cls):
        return {"required": {"enabled": ("BOOLEAN", {"default": False}),
                             "on_false": ("IMAGE", {"lazy": True})},
                "optional": {"on_true": ("IMAGE", {"lazy": True}), "mask": ("MASK", {"lazy": True})}}

    RETURN_TYPES = ("IMAGE",)
    FUNCTION = "select"
    CATEGORY = "Visual Finisher"

    def check_lazy_status(self, enabled, on_false=None, on_true=None, mask=None):
        if not enabled:
            return [] if on_false is not None else ["on_false"]
        return [name for name, value in (("on_true", on_true), ("mask", mask)) if value is None]

    def select(self, enabled, on_false=None, on_true=None, mask=None):
        value = on_true if enabled else on_false
        if value is None:
            raise ValueError("Connect the selected detailer image path")
        if enabled and mask is not None:
            return {"ui": {"vf_mask": [bool(mask.any().item())]}, "result": (value,)}
        return (value,)


class RestoreStudioSource:
    @classmethod
    def INPUT_TYPES(cls):
        return {"required": {"reference": ("STRING", {"default": "{}"})}}

    RETURN_TYPES = ("IMAGE",)
    FUNCTION = "load"
    CATEGORY = "Visual Finisher/internal"

    @classmethod
    def VALIDATE_INPUTS(cls, reference):
        try:
            resolve_image(json.loads(reference))
            return True
        except (ValueError, OSError, TypeError):
            return "Restore Studio source image is unavailable"

    @classmethod
    def IS_CHANGED(cls, reference):
        stat = resolve_image(json.loads(reference)).stat()
        return f"{stat.st_mtime_ns}:{stat.st_size}"

    def load(self, reference):
        import numpy as np
        import torch

        source = resolve_image(json.loads(reference))
        # Decode the full file, using the same RGB and EXIF conventions as ComfyUI's Load Image.
        # Configured external roots are outside the directories accepted by Load Image.
        with Image.open(source) as original:
            image = ImageOps.exif_transpose(original)
            if image.mode == "I":
                image = image.point(lambda value: value * (1 / 255))
            pixels = np.asarray(image.convert("RGB"), dtype=np.float32) / 255.0
        return (torch.from_numpy(pixels)[None, ...],)


def png_text(path, prompt, extra_pnginfo):
    metadata = PngImagePlugin.PngInfo()
    with Image.open(path) as original:
        existing = set(getattr(original, "text", {}))
        for key, value in getattr(original, "text", {}).items():
            if isinstance(value, str):
                metadata.add_itxt(key, value)
    for key, value in {"restore_studio_prompt": prompt, "restore_studio": extra_pnginfo}.items():
        while key in existing:
            key += "_"
        metadata.add_itxt(key, json.dumps(value, ensure_ascii=False))
    return metadata


class RestoreStudioTemporaryResult:
    @classmethod
    def INPUT_TYPES(cls):
        return {"required": {"images": ("IMAGE",), "reference": ("STRING",), "job": ("STRING",)},
                "optional": {"results_folder": ("STRING", {"default": ""})},
                "hidden": {"prompt": "PROMPT", "extra_pnginfo": "EXTRA_PNGINFO"}}

    RETURN_TYPES = ()
    FUNCTION = "save"
    OUTPUT_NODE = True
    CATEGORY = "Visual Finisher/internal"

    @classmethod
    def VALIDATE_INPUTS(cls, results_folder=""):
        if results_folder:
            try:
                _, _, folder = results_folder_path(results_folder)
                if not folder.is_dir():
                    return MISSING_RESULTS_FOLDER
            except (ValueError, OSError) as error:
                return str(error)
        return True

    def save(self, images, reference, job, prompt=None, extra_pnginfo=None, results_folder=""):
        import numpy as np

        source = resolve_image(json.loads(reference))
        if results_folder:
            root, result_root, parent = results_folder_path(results_folder)
            if not parent.is_dir():
                raise ValueError(MISSING_RESULTS_FOLDER)
            storage_type = "output"
            output = Path(folder_paths.get_output_directory()).resolve()
            if parent.is_relative_to(output):
                root = output
            else:
                storage_type = "studio"
        else:
            root = Path(folder_paths.get_temp_directory()).resolve()
            parent = inside(root, TEMP_FOLDER)
            parent.mkdir(parents=True, exist_ok=True)
            storage_type = "temp"

        token = UUID(job).hex
        metadata = png_text(source, prompt, extra_pnginfo)
        names = []
        # Stage incomplete files separately, then publish completed PNGs to a fresh job folder.
        with tempfile.TemporaryDirectory(prefix=".visual-finisher-", dir=parent) as temporary:
            staging = Path(temporary)
            for index, image in enumerate(images, 1):
                name = f"Restore_{index:03}.png"
                pixels = np.clip(255.0 * image.cpu().numpy(), 0, 255).astype(np.uint8)
                Image.fromarray(pixels).save(staging / f"{name}.partial", format="PNG",
                                             pnginfo=metadata, compress_level=4)
                names.append(name)
            folder = Path(tempfile.mkdtemp(prefix=f"{token}-", dir=parent))
            for name in names:
                (staging / f"{name}.partial").rename(folder / name)
        subfolder = folder.relative_to(root).as_posix()
        reference_base = {"subfolder": subfolder, "type": storage_type}
        if storage_type == "studio":
            reference_base["root"] = result_root
        return {"ui": {"images": [
            {"filename": name, **reference_base} for name in names
        ]}}


NODE_CLASS_MAPPINGS = {node.__name__: node for node in (
    RestoreStudioAnchor, RestoreStudioImageStage, RestoreStudioModelStage, RestoreStudioTextStage,
    RestoreStudioSamplingSteps, RestoreStudioSource, RestoreStudioTemporaryResult,
    RestoreStudioDetailPrompt, RestoreStudioDetailSwitch,
)}
NODE_DISPLAY_NAME_MAPPINGS = {
    "RestoreStudioDetailPrompt": "Visual Finisher · Detail Prompts",
    "RestoreStudioDetailSwitch": "Visual Finisher · Detail Switch",
    "RestoreStudioAnchor": "Visual Finisher · Base Image",
    "RestoreStudioSamplingSteps": "Visual Finisher · Sampling Steps",
    "RestoreStudioImageStage": "Visual Finisher · Image Stage",
    "RestoreStudioModelStage": "Visual Finisher · Model Stage",
    "RestoreStudioTextStage": "Visual Finisher · Prompt Stage",
    "RestoreStudioSource": "Visual Finisher · Selected Image (internal)",
    "RestoreStudioTemporaryResult": "Visual Finisher · Result Storage (internal)",
}
