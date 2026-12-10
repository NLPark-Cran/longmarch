"""Push longmarch to GitHub and deploy to mil.tt2.li.

Run:  python tools/ship.py github
      python tools/ship.py server
      python tools/ship.py deploy

Credentials come from .secrets/ next to the repo root, which is outside git.
"""

import json
import os
import shutil
import subprocess
import sys
import urllib.error
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SECRETS = os.path.join(os.path.dirname(ROOT), ".secrets")

GITHUB_PAT = ""
ROOT_PASSWORD = ""


def load_secrets():
    global GITHUB_PAT, ROOT_PASSWORD
    with open(os.path.join(SECRETS, "github_pat.txt"), encoding="utf-8") as f:
        GITHUB_PAT = f.read().strip()
    with open(os.path.join(SECRETS, "root_password.txt"), encoding="utf-8") as f:
        ROOT_PASSWORD = f.read().strip()


def api(method, path, payload=None):
    url = "https://api.github.com" + path
    body = json.dumps(payload).encode() if payload is not None else None
    request = urllib.request.Request(url, data=body, method=method)
    request.add_header("Authorization", "Bearer " + GITHUB_PAT)
    request.add_header("Accept", "application/vnd.github+json")
    request.add_header("X-GitHub-Api-Version", "2022-11-28")
    if body:
        request.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            text = response.read().decode()
            return response.status, json.loads(text) if text else None
    except urllib.error.HTTPError as error:
        return error.code, json.loads(error.read().decode() or "null")


def github():
    status, user = api("GET", "/user")
    if status != 200:
        print("auth failed", status, user)
        return 1
    login = user["login"]
    print("logged in as", login)

    status, repo = api("GET", "/repos/{0}/longmarch".format(login))
    if status == 404:
        status, repo = api(
            "POST",
            "/user/repos",
            {
                "name": "longmarch",
                "description": "长征：真实地形上的三维飞行，MoonBit 写",
                "private": False,
                "has_issues": True,
                "has_wiki": False,
                "auto_init": False,
            },
        )
        print("created", status, repo and repo.get("full_name"))
    else:
        print("exists", status, repo and repo.get("full_name"))

    if status not in (200, 201):
        print("repo error", status, repo)
        return 1

    remote = "https://x-access-token:{0}@github.com/{1}/longmarch.git".format(
        GITHUB_PAT, login
    )
    run(["git", "remote", "remove", "origin"], check=False)
    run(["git", "remote", "add", "origin", remote])
    run(["git", "push", "-u", "origin", "main"])
    run(["git", "remote", "set-url", "origin",
         "https://github.com/{0}/longmarch.git".format(login)])
    return 0


def run(command, check=True):
    print("$", " ".join(command))
    result = subprocess.run(
        command, cwd=ROOT, text=True, capture_output=True,
        encoding="utf-8", errors="replace",
    )
    if result.stdout and result.stdout.strip():
        print(result.stdout.strip())
    if result.stderr and result.stderr.strip():
        print(result.stderr.strip())
    if check and result.returncode != 0:
        raise SystemExit("failed: " + " ".join(command))
    return result


def connect():
    import paramiko

    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    client.connect(
        "103.42.182.181", username="root", password=ROOT_PASSWORD, timeout=25
    )
    return client


def ssh(client, command, check=True):
    print("$", command)
    _, stdout, stderr = client.exec_command(command, timeout=180)
    out = stdout.read().decode()
    err = stderr.read().decode()
    code = stdout.channel.recv_exit_status()
    if out.strip():
        print(out.strip())
    if err.strip():
        print("stderr:", err.strip())
    if check and code != 0:
        raise SystemExit("remote failed (%d): %s" % (code, command))
    return out


def server():
    client = connect()
    ssh(client, "uname -a; nginx -v; ls /etc/nginx/sites-enabled/")
    ssh(client, "mkdir -p /var/www/mil.tt2.li")
    client.close()
    return 0


def deploy():
    run([os.path.join(os.environ.get("SystemRoot", r"C:\Windows"), "System32",
                      "cmd.exe"), "/c", "C:\\lm\\.moon-build.bat"])

    publish = os.path.join(ROOT, "publish")
    shutil.rmtree(publish, ignore_errors=True)
    shutil.copytree(os.path.join(ROOT, "web"), publish)

    bundle = os.path.join(
        ROOT, "_build", "js", "debug", "build", "crina", "longmarch", "main", "main.js"
    )
    os.makedirs(os.path.join(publish, "_build", "main"))
    shutil.copy(bundle, os.path.join(publish, "_build", "main", "main.js"))

    # The page imports the build tree path; on the server it sits next to it.
    page = os.path.join(publish, "index.html")
    with open(page, encoding="utf-8") as f:
        html = f.read()
    html = html.replace(
        "../_build/js/debug/build/crina/longmarch/main/main.js",
        "./_build/main/main.js",
    )
    with open(page, "w", encoding="utf-8", newline="\n") as f:
        f.write(html)

    client = connect()
    sftp = client.open_sftp()
    upload_dir(sftp, publish, "/var/www/mil.tt2.li")
    sftp.close()
    ssh(client, "du -sh /var/www/mil.tt2.li; ls /var/www/mil.tt2.li")
    client.close()
    print("uploaded")
    return 0


def upload_dir(sftp, local, remote):
    try:
        sftp.mkdir(remote)
    except IOError:
        pass
    for name in os.listdir(local):
        source = os.path.join(local, name)
        target = remote + "/" + name
        if os.path.isdir(source):
            upload_dir(sftp, source, target)
        else:
            print("  ->", target)
            sftp.put(source, target)


if __name__ == "__main__":
    load_secrets()
    action = sys.argv[1] if len(sys.argv) > 1 else "github"
    sys.exit({"github": github, "server": server, "deploy": deploy}[action]())
