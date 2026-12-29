"""Offline release rehearsal. Every API response and identity is synthetic."""

import contextlib
import io
import json
import os
import subprocess
from pathlib import Path
import sys
import tarfile
import tempfile
from unittest.mock import patch
import zipfile

sys.path[:0] = [str(Path(__file__).resolve().parent), str(Path("scripts").resolve())]
import release
import submit_pages


def exercise(root, work):
    site, inner = release.pack(root, work / "artifact.tar")
    stream = io.BytesIO()
    with zipfile.ZipFile(stream, "w") as z:
        z.write(work / "artifact.tar", "artifact.tar")
    raw = stream.getvalue()
    outer = release.digest(raw)
    env = dict(
        GITHUB_REPOSITORY="mylogits-ai/mylogits-ai.github.io",
        GITHUB_EVENT_NAME="workflow_dispatch",
        GITHUB_REF="refs/heads/main",
        GITHUB_RUN_ID="123",
        GITHUB_RUN_ATTEMPT="1",
        GITHUB_SHA="a" * 40,
        SOURCE_SHA="b" * 64,
        ART_ID="42",
        ZIP_SHA=outer,
        TAR_SHA=inner,
        SITE_SHA=site,
        ACTIONS_ID_TOKEN_REQUEST_URL="https://test.invalid/",
        ACTIONS_ID_TOKEN_REQUEST_TOKEN="test",
    )
    name = "github-pages"
    receipt = dict(
        repository=env["GITHUB_REPOSITORY"],
        commit=env["GITHUB_SHA"],
        name=name,
        run="123",
        attempt="1",
        **{
            k: env[k]
            for k in ("SOURCE_SHA", "ART_ID", "ZIP_SHA", "TAR_SHA", "SITE_SHA")
        },
    )
    env["AUTHORIZED_RECEIPT"] = release.fingerprint(receipt)
    a = dict(
        name=name,
        id=42,
        expired=False,
        digest="sha256:" + outer,
        workflow_run=dict(id=123, head_sha=env["GITHUB_SHA"]),
    )
    monitoring = {
        "pending": (["queued", "pending", "deploying", "succeed"], None),
        "temporary": (["deployment_attempt_error", "succeed"], None),
        "timeout": (["pending"] * 60, "Status uncertain"),
        "unexpected": (["complete"], "Unexpected Pages status"),
        "missing": ([None], "Unexpected Pages status"),
        "wrong_type": ([[]], "Unexpected Pages status"),
        "unavailable": ([None], "Pages status unavailable"),
        "invalid_json": ([None], "Pages status unavailable"),
    }
    for terminal in ("deployment_failed", "deployment_content_failed",
                     "deployment_cancelled", "deployment_lost"):
        monitoring[terminal] = ([terminal], "Pages reported " + terminal)
    for fault in (
        "none",
        "replaced",
        "expired",
        "stale",
        "zip",
        "tar",
        "site",
        "receipt",
        "ref",
        "rerun",
        "moved",
        "deleted",
        *monitoring,
    ):
        seen, posts = [], []
        replies, expected = monitoring.get(fault, (["succeed"], None))
        polls = []
        cfg = env.copy()
        if fault in ("zip", "tar", "site"):
            cfg[fault.upper() + "_SHA"] = "0" * 64
        if fault == "receipt":
            cfg["AUTHORIZED_RECEIPT"] = ""
        if fault == "ref":
            cfg["GITHUB_REF"] = "refs/heads/other"
        if fault == "rerun":
            cfg["GITHUB_RUN_ATTEMPT"] = "2"
        if fault == "stale":
            cfg["SOURCE_SHA"] = "c" * 64

        def api(cmd, input=None):
            path = cmd[2]
            if path.endswith("artifacts?name=" + name):
                seen.append("lookup")
                item = dict(a, expired=fault == "expired")
                if fault == "replaced" and len(seen) > 1:
                    item["id"] = 43
                return json.dumps(dict(total_count=1, artifacts=[item])).encode()
            if path.endswith("artifacts/42/zip"):
                return raw
            if path.endswith("git/ref/heads/main"):
                return json.dumps(
                    dict(
                        object=dict(
                            sha="0" * 40 if fault == "moved" else cfg["GITHUB_SHA"]
                        )
                    )
                ).encode()
            if path.endswith("pages/deployments"):
                body = json.loads(input)
                assert body["artifact_id"] == 42 and "artifact_url" not in body
                assert (
                    body["pages_build_version"] == cfg["GITHUB_SHA"] and len(seen) == 2
                )
                posts.append(body["artifact_id"])
                if fault == "deleted":
                    raise ValueError("immutable ID no longer exists")
                return b'{"id":"test"}'
            assert cmd == ["gh", "api", "repos/mylogits-ai/mylogits-ai.github.io/pages/deployments/test"]
            assert input is None and posts == [42]
            polls.append(path)
            if fault == "unavailable":
                raise subprocess.CalledProcessError(1, cmd)
            if fault == "invalid_json":
                return b"{"
            if fault == "missing":
                return b"{}"
            return json.dumps({"status": replies[len(polls) - 1]}).encode()

        def verify(cmd, check):
            assert check and cmd == ["python3", "-I", "scripts/release.py", "deploy"]
            with patch.object(sys, "argv", ["release", "deploy"]):
                release.github()

        with (
            patch.dict(os.environ, cfg, clear=True),
            patch.object(submit_pages.time, "sleep"),
            patch.object(release.subprocess, "check_output", api),
            patch.object(release.subprocess, "run", verify),
            patch.object(
                submit_pages, "urlopen", return_value=io.BytesIO(b'{"value":"test"}')
            ),
            contextlib.redirect_stdout(io.StringIO()),
        ):
            try:
                submit_pages.submit()
            except (ValueError, SystemExit) as error:
                assert fault != "none"
                if fault in monitoring:
                    assert expected and str(error).startswith(expected)
            else:
                assert fault == "none" or (fault in monitoring and expected is None)
        monitored = fault == "none" or fault in monitoring
        assert posts == ([42] if monitored or fault == "deleted" else [])
        assert len(polls) == (len(replies) if monitored else 0)
        print("PASS", fault)
    print("site", site, "tar", inner, "simulated ZIP", outer)


def official(root, work):
    # Mirror the pinned uploader's Linux command, without uploading anything.
    target = work / "official.tar"
    subprocess.run([
        "tar", "--dereference", "--hard-dereference", "--directory", str(root),
        "-cf", str(target), "--exclude=.git", "--exclude=.github",
        "--exclude=.[^/]*", ".",
    ], check=True)
    data = target.read_bytes()
    site = release.inventory(root)

    def zipped(content):
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as archive:
            archive.writestr("artifact.tar", content)
        return buf.getvalue()

    raw = zipped(data)
    outer, inner = release.digest(raw), release.digest(data)
    assert release.verify(raw, outer, None, site) == inner
    print("PASS official archive", site)
    for name, kind in [
        ("../escape", b"0"), ("/absolute", b"0"), ("./.hidden", b"0"),
        ("index.html", b"0"), ("./index.html", b"2"), ("extra", b"1"),
        ("unexpected", b"0"), ("extra/", b"5"), ("pipe", b"6"),
        ("././index.html", b"0"), ("a//b", b"0"),
    ]:
        buf = io.BytesIO(data)
        with tarfile.open(fileobj=buf, mode="a") as tar:
            entry = tarfile.TarInfo(name)
            entry.type = kind
            if kind in (b"1", b"2"):
                entry.linkname = "index.html"
            tar.addfile(entry)
        bad = zipped(buf.getvalue())
        try:
            release.verify(bad, release.digest(bad), None, site)
        except ValueError:
            print("PASS reject", name, kind)
        else:
            raise AssertionError(name)

    repo = "mylogits-ai/mylogits-ai.github.io"
    commit = "a" * 40
    env = dict(GITHUB_REPOSITORY=repo, GITHUB_REF="refs/heads/main",
               GITHUB_EVENT_NAME="workflow_dispatch", GITHUB_RUN_ATTEMPT="1",
               GITHUB_RUN_ID="123", GITHUB_SHA=commit, ART_ID="42",
               SOURCE_SHA="b" * 64, SITE_SHA=site, GITHUB_OUTPUT=str(work / "out"))
    receipt = dict(repository=repo, commit=commit, run="123", attempt="1",
                   name="github-pages", ART_ID="42", ZIP_SHA=outer, TAR_SHA=inner,
                   SITE_SHA=site, SOURCE_SHA=env["SOURCE_SHA"])
    for case in ("inspect", "deploy", "duplicate", "missing", "changed-id",
                 "changed-digest", "moved", "wrong-receipt", "expired"):
        calls = []

        def api(cmd):
            assert cmd[:2] == ["gh", "api"] and len(cmd) == 3
            path = cmd[2].removeprefix("repos/" + repo + "/")
            if path == "actions/artifacts/42/zip":
                return raw
            if path == "git/ref/heads/main":
                return json.dumps(dict(object=dict(sha="" if case == "moved" else commit)))
            assert path == "actions/runs/123/artifacts?name=github-pages"
            calls.append(path)
            last = len(calls) == 2
            item = dict(id=43 if last and case == "changed-id" else 42,
                        name="github-pages", expired=case == "expired",
                        digest="sha256:" + ("0" * 64 if last and case == "changed-digest" else outer),
                        workflow_run=dict(id=123, head_sha=commit))
            count = {"duplicate": 2, "missing": 0}.get(case, 1)
            return json.dumps(dict(total_count=count, artifacts=[item] * count))

        cfg = env.copy()
        if case != "inspect":
            cfg.update(ZIP_SHA=outer, TAR_SHA=inner, AUTHORIZED_RECEIPT=(
                "" if case == "wrong-receipt" else release.fingerprint(receipt)))
        with (patch.dict(os.environ, cfg, clear=True),
              patch.object(release.subprocess, "check_output", api),
              patch.object(sys, "argv", ["release", "inspect" if case == "inspect" else "deploy"]),
              contextlib.redirect_stdout(io.StringIO()) as log):
            try:
                release.github()
            except ValueError:
                assert case not in ("inspect", "deploy")
            else:
                assert case in ("inspect", "deploy") and len(calls) == 2
                assert release.fingerprint(receipt) in log.getvalue()
        print("PASS official", case)
    assert (work / "out").read_text() == f"zip={outer}\ntar={inner}\n"


with tempfile.TemporaryDirectory() as tmp:
    work = Path(tmp)
    if len(sys.argv) >= 2:
        root = Path(sys.argv[1])
    else:
        root = work / "fixture"
        root.mkdir()
        for page in ["index.html", "404.html"]:
            (root / page).write_text("Synthetic packaging test")
    official(root, work)
    if "--official-only" not in sys.argv:
        exercise(root, work)
