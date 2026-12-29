"""Submit the reverified immutable artifact exactly once. No build or name lookup."""

import json
import os
import re
import subprocess
import time
from urllib.request import Request, urlopen


def require(ok):
    if not ok:
        raise SystemExit("Pages identity or deployment check failed")


def submit():
    env = os.environ
    repo = "mylogits-ai/mylogits-ai.github.io"
    commit = env["GITHUB_SHA"]
    artifact = env["ART_ID"]
    require(env["GITHUB_REPOSITORY"] == repo and env["GITHUB_REF"] == "refs/heads/main")
    require(
        env["GITHUB_EVENT_NAME"] == "workflow_dispatch"
        and env["GITHUB_RUN_ATTEMPT"] == "1"
    )
    require(
        re.fullmatch("[a-f0-9]{40}", commit) and re.fullmatch("[1-9][0-9]*", artifact)
    )

    def api(path, body=None):
        args = ["gh", "api", "repos/" + repo + "/" + path]
        if body is not None:
            args.extend(["--method", "POST", "--input", "-"])
        return json.loads(subprocess.check_output(args, input=body))

    # This verifies the protected receipt AND downloads the artifact by ART_ID.
    subprocess.run(["python3", "-I", "scripts/release.py", "deploy"], check=True)
    require(api("git/ref/heads/main")["object"]["sha"] == commit)
    req = Request(
        env["ACTIONS_ID_TOKEN_REQUEST_URL"],
        headers={"Authorization": "Bearer " + env["ACTIONS_ID_TOKEN_REQUEST_TOKEN"]},
    )
    with urlopen(req, timeout=20) as response:
        token = json.load(response)["value"]
    require(isinstance(token, str) and token)
    endpoint = "pages/deployments"
    body = json.dumps(
        dict(
            artifact_id=int(artifact),
            pages_build_version=commit,
            environment="github-pages",
            oidc_token=token,
        )
    ).encode()
    deployment = str(api(endpoint, body)["id"])
    require(re.fullmatch("[a-zA-Z0-9_-]+", deployment))
    print("Pages deployment", deployment, "artifact", artifact, flush=True)
    for _ in range(60):
        try:
            result = api(f"{endpoint}/{deployment}")
        except (subprocess.CalledProcessError, ValueError) as error:
            raise SystemExit("Pages status unavailable. Inspect before retrying.") from error
        status = result.get("status") if isinstance(result, dict) else None
        if status == "succeed":
            return
        if status in ("deployment_failed", "deployment_content_failed",
                      "deployment_cancelled", "deployment_lost"):
            raise SystemExit(f"Pages reported {status}")
        if status not in (
            "queued", "pending", "deploying", "in_progress", "updating_pages",
            "syncing_files", "deployment_attempt_error", "unknown_status", "not_found",
        ):
            raise SystemExit("Unexpected Pages status. Inspect before retrying.")
        time.sleep(10)
    raise SystemExit(
        "Status uncertain. Inspect the deployment before any new operation."
    )


if __name__ == "__main__":
    submit()
