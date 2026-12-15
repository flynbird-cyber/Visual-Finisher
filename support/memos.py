"""Local text files. The only source of an external destination is the native picker."""
from pathlib import Path
from .. import style_library as fs


def name_of(value, new=False):
    name = value.strip() if isinstance(value, str) else ""
    if new and not name.lower().endswith(".txt"):
        name += ".txt"
    if not name.lower().endswith(".txt"):
        raise fs.StyleError(434)
    # Reuse the style filename validator for reserved device names and separators.
    fs.filename(name[:-4] + ".json")
    return name


def suggested_name(folder, personal=False):
    prefix = "UserMemo" if personal else "Memo"
    taken = {p.name.casefold() for p in folder.iterdir()}
    counter = 1
    while f"{prefix}{counter:03d}.txt".casefold() in taken:
        counter += 1
    return f"{prefix}{counter:03d}.txt"


def text_bytes(value):
    if not isinstance(value, str) or "\0" in value:
        raise fs.StyleError(448)
    data = value.encode("utf-8")
    if len(data) > fs.LIMIT:
        raise fs.StyleError(448)
    return data


class Memos(fs.Library):
    def __init__(self, user_dir, profile):
        super().__init__(user_dir, profile)
        self.default = self.default.with_name("memos")
        self.settings = self.settings.with_name(self.settings.name.replace("_styles_", "_memos_"))

    def _run(self, req, selected, suggested):
        action = req.get("action")
        if action not in ("browse", "load", "save", "userSave", "rename", "delete"):
            raise fs.StyleError(434)
        if action == "userSave" and selected is None:
            return {"cancelled": True}
        if action == "userSave":
            dest = Path(selected)
            root = self.ensure_folder(dest.parent.resolve(strict=True))
            name = suggested_name(root, True) if dest.name == suggested else name_of(dest.name, True)
            fs.fresh(root, name)
            fs.write_file(root / name, text_bytes(req.get("text")), create=True)
            try:
                _, before = self.state()
                settings = fs.encoded(dict(path="", file="", user=str(root)))
                if before != settings:
                    fs.write_file(self.settings, settings, create=not before, expected=before or None)
            except (OSError, ValueError, RuntimeError):
                pass  # Remembering the last folder must not invalidate a completed save.
            return dict(saved=name, path=str(root))

        root = self.ensure_folder(self.default, True)
        if action == "browse":
            names = []
            for item in root.iterdir():
                try:
                    if name_of(item.name) == item.name and fs.regular(item):
                        names.append(item.name)
                except (ValueError, OSError, RuntimeError):
                    continue
            return dict(path=str(root), files=sorted(names, key=str.casefold), next=suggested_name(root))
        if action == "save":
            name = name_of(req.get("name"), True)
            fs.fresh(root, name)
            fs.write_file(root / name, text_bytes(req.get("text")), create=True)
            return dict(saved=name, path=str(root))
        path = root / name_of(req.get("target"))
        raw = fs.read_file(path)
        try:
            text = raw.decode("utf-8-sig")
        except UnicodeDecodeError as error:
            raise fs.StyleError(448) from error
        if "\0" in text:
            raise fs.StyleError(448)
        if action == "load":
            return dict(text=text, revision=fs.digest(raw))
        if fs.digest(raw) != req.get("revision"):
            raise fs.StyleError(433)
        if action == "rename":
            name = name_of(req.get("name"), True)
            fs.fresh(root, name)
            fs.write_file(root / name, raw, create=True)
        if fs.read_file(path) != raw:
            raise fs.StyleError(433)
        path.unlink()
        return {"done": True}
