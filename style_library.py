"""Named prompt pairs. Only the native picker can authorize an additional directory."""
import csv
from hashlib import sha256
import io
import json
import os
from pathlib import Path
import tempfile
from threading import Lock

FORMAT = "visual-finisher-styles-v1"
COLUMNS = ("name", "prompt", "negative_prompt")
LIMIT = 32 * 1024 * 1024
LOCK = Lock()


class StyleError(ValueError):
    """Stable panel message number, independent of the UI language."""
    def __init__(self, code):
        self.code = code
        super().__init__(str(code))


def filename(value, *, new=False):
    name = value.strip() if isinstance(value, str) else ""
    if new and not name.lower().endswith(".json"):
        name += ".json"
    stem = name.rpartition(".")[0]
    if (not stem.strip(" .") or name.startswith(".") or stem.endswith((" ", ".")) or len(name.encode("utf8")) > 240
            or not name.lower().endswith((".json", ".csv")) or any(
                c in '<>:"/\\|?*' or ord(c) < 32 for c in name)
            or stem.partition(".")[0].strip().upper() in {
                "CON", "PRN", "AUX", "NUL", *(f"{n}{i}" for n in ("COM","LPT") for i in range(10))}):
        raise StyleError(434)
    return name


def pairs(data, csv_file=False):
    if len(data) > LIMIT:
        raise StyleError(436)
    try:
        text = data.decode("utf-8-sig")
        if csv_file:
            reader = csv.reader(io.StringIO(text, newline=""), strict=True)
            if tuple(v.strip().lower() for v in next(reader)) != COLUMNS:
                raise StyleError(436)
            rows = [dict(zip(COLUMNS, row, strict=True)) for row in reader if row]
        else:
            value = json.loads(text)
            if not isinstance(value, dict) or set(value) != {"format", "styles"} or value["format"] != FORMAT:
                raise StyleError(436)
            rows = value["styles"]
        if not isinstance(rows, list) or any(not isinstance(row, dict) or set(row) != set(COLUMNS)
                or any(not isinstance(row[k], str) for k in COLUMNS) for row in rows):
            raise StyleError(436)
        return rows
    except (ValueError, csv.Error, StopIteration, RecursionError) as exc:
        raise StyleError(436) from exc


def encoded(value):
    data = (json.dumps(value, ensure_ascii=False, indent=2)+"\n").encode("utf-8")
    if len(data) > LIMIT:
        raise StyleError(436)
    return data


def regular(file):
    return file.is_file() and file.resolve(strict=True) == file and not file.is_symlink()


def read_file(path):
    if not regular(path):
        raise StyleError(432)
    with path.open("rb") as f:
        data = f.read(LIMIT + 1)
    if len(data) > LIMIT:
        raise StyleError(436)
    return data


def write_file(path, data, *, create=False, expected=None):
    # Do not replace foreign or stale files. Stage each update next to its destination.
    if create:
        try:
            f = path.open("xb")
        except FileExistsError as exc:
            raise StyleError(435) from exc
        try:
            with f:
                f.write(data)
                f.flush()
                os.fsync(f.fileno())
        except OSError:
            path.unlink(missing_ok=True)
            raise
        return
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as f:
        tmp = Path(f.name)
    try:
        with tmp.open("wb") as f:
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
        if expected is not None and read_file(path) != expected:
            raise StyleError(433)
        tmp.replace(path)
    finally:
        tmp.unlink(missing_ok=True)


def listed(root):
    result = []
    for p in root.iterdir():
        try:
            if filename(p.name) != p.name or not regular(p):
                continue
            with p.open("rb") as f:
                head = f.read(4096).decode("utf-8-sig", errors="ignore")
            if p.suffix.lower() == ".csv":
                if tuple(v.strip().lower() for v in next(csv.reader(io.StringIO(head)))) != COLUMNS:
                    continue
            elif FORMAT not in head:
                continue
            result.append(p.name)
        except (ValueError, OSError, RuntimeError, csv.Error, StopIteration):
            continue
    return sorted(result, key=str.casefold)


def mutate(rows, req):
    action = req["action"]
    index = req.get("index")
    if action != "add" and (type(index) is not int or not 0 <= index < len(rows)):
        raise StyleError(433)
    if action == "delete":
        rows.pop(index)
        return
    if action == "update":
        name = rows[index]["name"]
    else:
        name = req.get("name")
        if not isinstance(name, str) or not name.strip() or len(name) > 256 or any(ord(c)<32 for c in name):
            raise StyleError(434)
        name = name.strip()
        if any(r["name"].strip().casefold() == name.casefold() for i,r in enumerate(rows)
               if action == "add" or i != index):
            raise StyleError(435)
    if action == "rename":
        rows[index]["name"] = name
        return
    if not all(isinstance(req.get(k), str) for k in COLUMNS[1:]):
        raise StyleError(436)
    pair = dict(name=name, prompt=req["prompt"], negative_prompt=req["negative_prompt"])
    if action == "add":
        rows.append(pair)
    else:
        rows[index] = pair


class Library:
    def __init__(self, user_dir, profile):
        root = Path(user_dir).resolve()
        home = Path(profile).absolute()
        if home.parent != root or home.resolve() != home:
            raise StyleError(437)
        self.default = home / "Visual-Finisher" / "styles"
        # Like the existing folder registry, keep authorization outside public userdata.
        tag = sha256(str(home).encode()).hexdigest()[:24]
        self.settings = root / ("visual_finisher_styles_" + tag + ".json")

    def state(self):
        if not self.settings.exists():
            return {}, b""
        raw = read_file(self.settings)
        try:
            state = json.loads(raw)
            if isinstance(state, dict) and all(isinstance(state.get(k), str) for k in ("path","file")):
                return state, raw
        except ValueError:
            pass
        return {}, raw

    @staticmethod
    def ensure_folder(root, make=False):
        if not root.is_absolute() or root.resolve() != root:
            raise StyleError(432)
        if make:
            root.mkdir(parents=True, exist_ok=True)
        if not root.is_dir() or root.resolve(strict=True) != root:
            raise StyleError(432)
        return root

    def start(self):
        state, _ = self.state()
        for value in (state.get("user"), Path.home() / "Documents", Path.home()):
            if value and Path(value).is_dir():
                return Path(value).resolve()
        return self.ensure_folder(self.default, True)

    def run(self, req, selected=None, suggested=None):
        with LOCK:
            return self._run(req, selected, suggested)

    def _run(self, req, selected, suggested):
        action = req.get("action")
        state, raw_state = self.state()
        if action not in ("list", "browse") and req.get("state") != digest(raw_state):
            raise StyleError(433)
        user = state.get("user", "")
        current = state.get("file", "")
        active = Path(state.get("path") or self.default)
        if action in ("choose", "userSave") and selected is None:
            return {"cancelled": True}
        if action == "choose":
            active = self.ensure_folder(Path(selected).resolve(strict=True))
            user, current = str(active), ""
        elif action in ("default", "user"):
            if action == "user" and not user:
                raise StyleError(432)
            active, current = (self.default if action == "default" else Path(user)), ""

        # The fixed dialog never accepts a directory from HTTP. Management is
        # restricted to existing, identifiable style files in this one directory.
        saved = ""
        if action in ("browse", "fixedSave", "renameFile", "deleteFile"):
            root = self.ensure_folder(self.default, True)
            if action == "browse":
                return inventory(root, raw_state)
            if action == "fixedSave":
                saved = save_one(root, req.get("name"), req)
            else:
                old_name = filename(req.get("target"))
                if old_name not in listed(root) or not old_name.lower().endswith(".json"):
                    raise StyleError(433)
                source = root / old_name
                old = read_file(source)
                pairs(old)
                if digest(old) != req.get("targetRevision"):
                    raise StyleError(433)
                renamed = ""
                if action == "renameFile":
                    renamed = filename(req.get("name"), new=True)
                    fresh(root, renamed)
                    # Exclusive destination even on platforms where rename overwrites.
                    write_file(root / renamed, old, create=True)
                if read_file(source) != old:
                    raise StyleError(433)
                source.unlink()
                if active == root and current == old_name:
                    current = renamed
        elif action == "userSave":
            # Only the OS save dialog supplies this path. Do not take it from req.
            root = self.ensure_folder(Path(selected).parent.resolve(strict=True))
            user = str(root)
            name = Path(selected).name
            if name == suggested:
                name = next_file(root, True)
            saved = save_one(root, name, req)
        elif action not in ("list","default","user","choose","open","new","copy","import",
                            "add","rename","delete","update"):
            raise StyleError(434)

        def snapshot(files, rows, data, warning=None):
            nonlocal raw_state
            new_state = dict(path="" if active == self.default else str(active), file=current, user=user)
            if new_state != state:
                new = encoded(new_state)
                self.settings.parent.mkdir(parents=True, exist_ok=True)
                write_file(self.settings, new, create=not raw_state, expected=raw_state or None)
                raw_state = new
            return dict(path=str(active), defaultPath=str(self.default), userPath=user,
                        isDefault=active == self.default, file=current, files=files,
                        styles=rows, revision=digest(data), state=digest(raw_state),
                        next=next_file(active, active != self.default) if active.is_dir() and active.resolve()==active else "",
                        saved=saved, warning=warning)

        # Quick saves leave the open collection unchanged. Do not implicitly
        # replace or recreate a missing file if the user removed it in Explorer.
        passive = action in ("list", "fixedSave", "userSave", "renameFile", "deleteFile")
        try:
            active = self.ensure_folder(active, active == self.default)
            files = listed(active)
        except (StyleError, OSError):
            if passive:
                return snapshot([], [], b"", 432)
            raise
        changed = action in ("add","update","rename","delete")
        creating = action in ("new","copy","import")
        if action == "open":
            current = filename(req.get("file"))
        if not current and not creating and files:
            current = next((f for f in files if f.lower().endswith(".json")), files[0])
        rows, raw = [], b""
        if current and action not in ("new","import"):
            try:
                if current not in files:
                    raise StyleError(432)
                raw = read_file(active / current)
                rows = pairs(raw, current.lower().endswith(".csv"))
            except (StyleError, OSError, RuntimeError):
                if passive:
                    return snapshot(files, [], b"", 432)
                raise
        if changed or action == "copy":
            if not current or req.get("revision") != digest(raw) or req.get("file") != current:
                raise StyleError(433)
        if changed:
            if current.lower().endswith(".csv"):
                raise StyleError(439)
            mutate(rows, req)
            updated = encoded(dict(format=FORMAT, styles=rows))
            write_file(active / current, updated, expected=raw)
            raw = updated
        if creating or (not raw_state and not current and action == "list"):
            name = req.get("name") if creating else req.get("initial", "My Styles")
            current = filename(name, new=True)
            fresh(active, current)
            if action == "import":
                text = req.get("content")
                if not isinstance(text, str):
                    raise StyleError(436)
                rows = pairs(text.encode("utf-8"), req.get("csv") is True)
            raw = encoded(dict(format=FORMAT, styles=rows))
            write_file(active / current, raw, create=True)
            files = sorted([*files, current], key=str.casefold)
        return snapshot(files, rows, raw)


def digest(data):
    return sha256(data).hexdigest()


def fresh(root, name):
    if any(p.name.casefold() == name.casefold() for p in root.iterdir()):
        raise StyleError(435)


def next_file(root, user=False):
    prefix = "UserStyle" if user else "Style"
    taken = {p.name.casefold() for p in root.iterdir()}
    index = 1
    while f"{prefix}{index:03d}.json".casefold() in taken:
        index += 1
    return f"{prefix}{index:03d}.json"


def save_one(root, name, req):
    name = filename(name, new=True)
    fresh(root, name)
    rows = []
    mutate(rows, dict(action="add", name=name[:-5], prompt=req.get("prompt"),
                      negative_prompt=req.get("negative_prompt")))
    write_file(root / name, encoded(dict(format=FORMAT, styles=rows)), create=True)
    return name


def inventory(root, raw_state):
    files = []
    for name in listed(root):
        if not name.lower().endswith(".json"):
            continue
        try:
            data = read_file(root / name)
            pairs(data)
            files.append({"name":name, "revision":digest(data)})
        except (StyleError, OSError):
            continue
    return dict(path=str(root), files=files, next=next_file(root), state=digest(raw_state))
