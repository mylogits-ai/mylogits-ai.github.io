"""Inspect the official Pages upload. Verify GitHub's outer ZIP, the inner Pages tar and the site independently."""

import hashlib, io, json, os, re, stat, subprocess, sys, tarfile, zipfile
from pathlib import Path


def require(ok):
    if not ok:
        raise ValueError("release identity or inventory mismatch")


def digest(data):
    return hashlib.sha256(data).hexdigest()


def fingerprint(items):
    return digest(json.dumps(items, sort_keys=True, separators=(",", ":")).encode())


def source():
    files = subprocess.check_output(["git", "ls-files", "-z"]).decode().split("\0")[:-1]
    require(
        all(
            Path(f).is_file()
            and not Path(f).is_symlink()
            and Path(f).stat().st_nlink == 1
            for f in files
        )
    )
    require(
        not subprocess.check_output(
            ["git", "status", "--porcelain", "--untracked-files=all"]
        )
    )
    return fingerprint({f: digest(Path(f).read_bytes()) for f in files})


def valid(name):
    require(
        name
        and "\\" not in name
        and ":" not in name
        and name.isprintable()
        and all(s and not s.startswith(".") for s in name.split("/"))
    )


def inventory(root):
    # The official uploader dereferences links. Reject them before upload.
    require(root.is_dir() and not root.is_symlink())
    files = {}
    for path in root.rglob("*"):
        name = path.relative_to(root).as_posix()
        valid(name)
        require(not path.is_symlink())
        if path.is_dir():
            continue
        require(path.is_file() and path.stat().st_nlink == 1)
        files[name] = digest(path.read_bytes())
    require("index.html" in files and "404.html" in files)
    return fingerprint(files)


def pack(root, target):
    """Historical deterministic packager for offline regression tests only."""
    files = {}
    with tarfile.open(target, "x", format=tarfile.USTAR_FORMAT) as tar:
        for path in sorted(root.rglob("*")):
            require(not path.is_symlink())
            if path.is_dir():
                continue
            require(path.is_file() and path.stat().st_nlink == 1)
            name = path.relative_to(root).as_posix()
            valid(name)
            raw = path.read_bytes()
            info = tarfile.TarInfo(name)
            info.size = len(raw)
            tar.addfile(info, io.BytesIO(raw))
            files[name] = digest(raw)
    require("index.html" in files and "404.html" in files)
    return fingerprint(files), digest(target.read_bytes())


def verify(raw, outer, inner, site):
    require(digest(raw) == outer)
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        require(z.namelist() == ["artifact.tar"])
        entry = z.infolist()[0]
        require(entry.orig_filename == entry.filename)
        require(stat.S_IFMT(entry.external_attr >> 16) in (0, stat.S_IFREG))
        data = z.read(entry)
    actual = digest(data)
    require(inner is None or actual == inner)
    files, directories, seen = {}, set(), set()
    with tarfile.open(fileobj=io.BytesIO(data), mode="r:") as tar:
        for f in tar:
            # GNU tar includes ./ and explicit directories. Never extract to disk.
            name = "" if f.name == "." else f.name.removeprefix("./")
            require(name not in seen and not f.linkname)
            seen.add(name)
            if name:
                valid(name)
            if f.isdir():
                require(f.size == 0)
                directories.add(name)
            else:
                require(name and f.type in (tarfile.REGTYPE, tarfile.AREGTYPE))
                files[name] = digest(tar.extractfile(f).read())
        require(len(data) >= tar.offset + 1024 and not any(data[tar.offset:]))
    parents = {str(p) for name in files for p in Path(name).parents}
    require(not parents.intersection(files) and directories <= parents | {""})
    require(fingerprint(files) == site)
    return actual


def github():
    e = os.environ
    run, attempt, commit = e["GITHUB_RUN_ID"], e["GITHUB_RUN_ATTEMPT"], e["GITHUB_SHA"]
    repo = e["GITHUB_REPOSITORY"]
    require(repo == "mylogits-ai/mylogits-ai.github.io" and attempt == "1")
    require(e["GITHUB_REF"] == "refs/heads/main" and e["GITHUB_EVENT_NAME"] == "workflow_dispatch")
    require(re.fullmatch("[1-9][0-9]*", e["ART_ID"]))
    name = "github-pages"

    def api(path):
        return subprocess.check_output(["gh", "api", f"repos/{repo}/{path}"])

    def metadata():
        items = json.loads(api(f"actions/runs/{run}/artifacts?name={name}"))
        require(items["total_count"] == 1)
        a, = items["artifacts"]
        require(
            str(a["id"]) == e["ART_ID"]
            and a["name"] == name and a["expired"] is False
            and a["workflow_run"]["head_sha"] == commit
            and str(a["workflow_run"]["id"]) == run
            and re.fullmatch("sha256:[0-9a-f]{64}", a["digest"])
        )
        return a["digest"][7:]

    deploy = sys.argv[1] == "deploy"
    outer = metadata()
    if deploy:
        require(outer == e["ZIP_SHA"])
    inner = verify(api("actions/artifacts/" + e["ART_ID"] + "/zip"), outer,
                   e["TAR_SHA"] if deploy else None, e["SITE_SHA"])
    receipt = dict(repository=repo, commit=commit, run=run, attempt=attempt,
                   name=name, SOURCE_SHA=e["SOURCE_SHA"], ART_ID=e["ART_ID"],
                   ZIP_SHA=outer, TAR_SHA=inner, SITE_SHA=e["SITE_SHA"])
    print(json.dumps(receipt, sort_keys=True))
    print("Receipt SHA-256", fingerprint(receipt))
    if deploy:
        require(e["AUTHORIZED_RECEIPT"] == fingerprint(receipt))
        require(json.loads(api("git/ref/heads/main"))["object"]["sha"] == commit)
    require(metadata() == outer)
    if not deploy:
        with open(e["GITHUB_OUTPUT"], "a") as out:
            print("zip=" + outer, "tar=" + inner, sep="\n", file=out)


if __name__ == "__main__":
    if sys.argv[1] == "inventory":
        s = source()
        require(s == os.environ["EXPECTED"])
        site = inventory(Path("dist"))
        # Initial launch freeze. Reassess explicitly before any content change.
        require(site == "d6cdadf7f686b8c402e845084f9458e8e250c318404d1590f675d8e5c78d5592")
        print("source=" + s, "site=" + site, sep="\n")
    elif sys.argv[1] in ["inspect", "deploy"]:
        github()
    else:
        raise SystemExit(2)
