"""Package once. Verify GitHub's outer ZIP, the inner Pages tar and the site independently."""

import hashlib, json, io, os, subprocess, sys, tarfile, zipfile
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
        and all(s and not s.startswith(".") for s in name.split("/"))
    )


def pack(root, target):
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
        data = z.read("artifact.tar")
    require(digest(data) == inner)
    files = {}
    with tarfile.open(fileobj=io.BytesIO(data), mode="r:") as tar:
        for f in tar:
            valid(f.name)
            require(f.isreg() and f.name not in files)
            files[f.name] = digest(tar.extractfile(f).read())
    require(fingerprint(files) == site)


def github():
    e = os.environ
    run, attempt, commit = e["GITHUB_RUN_ID"], e["GITHUB_RUN_ATTEMPT"], e["GITHUB_SHA"]
    name = "pages-" + run + "-" + attempt

    def api(path):
        return subprocess.check_output(
            ["gh", "api", "repos/" + e["GITHUB_REPOSITORY"] + "/actions/" + path]
        )

    def metadata():
        items = json.loads(api("runs/" + run + "/artifacts?name=" + name))
        require(items["total_count"] == 1)
        a = items["artifacts"][0]
        require(
            str(a["id"]) == e["ART_ID"]
            and a["name"] == name
            and a["expired"] is False
            and a["digest"] == "sha256:" + e["ZIP_SHA"]
            and a["workflow_run"]["head_sha"] == commit
            and str(a["workflow_run"]["id"]) == run
        )

    metadata()
    verify(
        api("artifacts/" + e["ART_ID"] + "/zip"),
        e["ZIP_SHA"],
        e["TAR_SHA"],
        e["SITE_SHA"],
    )
    metadata()
    receipt = dict(
        repository=e["GITHUB_REPOSITORY"],
        commit=commit,
        run=run,
        attempt=attempt,
        name=name,
        **{k: e[k] for k in ["SOURCE_SHA", "ART_ID", "ZIP_SHA", "TAR_SHA", "SITE_SHA"]},
    )
    print(json.dumps(receipt, sort_keys=True))
    print("Receipt SHA-256", fingerprint(receipt))
    if sys.argv[1] == "deploy":
        require(e["AUTHORIZED_RECEIPT"] == fingerprint(receipt))


if __name__ == "__main__":
    if sys.argv[1] == "pack":
        s = source()
        site, tar = pack(Path("dist"), Path(os.environ["RUNNER_TEMP"]) / "artifact.tar")
        print("source=" + s, "site=" + site, "tar=" + tar, sep="\n")
    elif sys.argv[1] in ["verify", "deploy"]:
        github()
    else:
        raise SystemExit(2)
