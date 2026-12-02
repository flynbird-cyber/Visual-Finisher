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

import folder_paths
from aiohttp import web
from PIL import Image, ImageOps, PngImagePlugin
from server import PromptServer

WEB_DIRECTORY = "./web"
ROUTE = "/restore-studio/v04"
SERVER_SESSION = uuid4().hex
MAX_RESTORE_COUNT = 20_000
FORMATS = {".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp"}
GROUPS = ("hires", "refiner", "detailer", "freeu", "dynamic", "ultimate")
TEMP_FOLDER = "restore_studio_v04"
MISSING_RESULTS_FOLDER = "The results folder is missing. Create it again in Visual Finisher."
routes = PromptServer.instance.routes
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


def track_terminal_job(payload):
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


def choose_directory(title, start):
    env = {**os.environ, "VF_PICKER_TITLE": title, "VF_PICKER_START": str(start)}
    if os.name == "nt":
        powershell = Path(os.environ.get("SystemRoot", "C:/Windows")) / "System32/WindowsPowerShell/v1.0/powershell.exe"
        script = base64.b64encode(WINDOWS_FOLDER_PICKER.encode("utf-16le")).decode("ascii")
        command = [str(powershell), "-NoLogo", "-NoProfile", "-NonInteractive", "-STA", "-EncodedCommand", script]
    elif sys.platform == "darwin":
        command = ["/usr/bin/osascript", "-e", "on run argv",
                   "-e", "return POSIX path of (choose folder with prompt (item 1 of argv) default location (POSIX file (item 2 of argv)))",
                   "-e", "end run", title, str(start)]
    else:
        command = [sys.executable, "-X", "utf8", "-c", TK_FOLDER_PICKER]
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
    return Path((base64.b64decode(value) if os.name == "nt" else value).decode("utf-8")).resolve(strict=True)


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
        return {"required": {"steps": ("INT", {"default": 35, "min": 1, "max": 150})}}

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
)}
NODE_DISPLAY_NAME_MAPPINGS = {
    "RestoreStudioAnchor": "Visual Finisher · Base Image",
    "RestoreStudioSamplingSteps": "Visual Finisher · Sampling Steps",
    "RestoreStudioImageStage": "Visual Finisher · Image Stage",
    "RestoreStudioModelStage": "Visual Finisher · Model Stage",
    "RestoreStudioTextStage": "Visual Finisher · Prompt Stage",
    "RestoreStudioSource": "Visual Finisher · Selected Image (internal)",
    "RestoreStudioTemporaryResult": "Visual Finisher · Result Storage (internal)",
}
