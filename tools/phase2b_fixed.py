#!/usr/bin/env python3
"""SKY RUNNER VERSE - Phase 2b
Runs the multiplayer server with native Node TypeScript (no tsx/esbuild, which crash on Termux),
then proves it works with automated tests, and only then commits.
It never touches your game files. Safe to run again.
"""
import json
import os
import re
import signal
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path.home() / "sky-runner"
BASE = "http://127.0.0.1:8787"
LOG = Path.home() / "sr_server.log"


def say(msg):
    print("\n==> " + msg, flush=True)


def die(msg, detail=""):
    if detail:
        print(detail[-2000:])
    sys.exit("\nSTOPPED: " + msg + "\nYour game files were not modified.")


def run(cmd, cwd=None, timeout=180):
    r = subprocess.run(cmd, shell=True, capture_output=True, text=True, cwd=cwd, timeout=timeout)
    return r.returncode, (r.stdout + r.stderr).strip()


def http(method, path, body=None, token=None):
    headers = {"content-type": "application/json"}
    if token:
        headers["authorization"] = "Bearer " + token
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(BASE + path, method=method, data=data, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=5) as r:
            return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        try:
            return e.code, json.loads(e.read() or b"{}")
        except Exception:
            return e.code, {}


# ------------------------------------------------------------ 0. sanity
if not (ROOT / "src" / "main.ts").exists():
    die("~/sky-runner/src/main.ts not found")
os.chdir(ROOT)
for f in ("server/src/index.ts", "server/src/bot.ts", "server/package.json",
          "server/tsconfig.json", "shared/protocol.ts"):
    if not Path(f).exists():
        die("missing " + f + ". Run tools/phase2.py first so it creates the server files.")

# ------------------------------------------------------------ 1. node version
say("Check Node version")
code, out = run("node --version")
m = re.match(r"v(\d+)\.(\d+)", out)
if code != 0 or not m:
    die("node not found", out)
major, minor = int(m.group(1)), int(m.group(2))
print("Node " + out)
if (major, minor) < (22, 6):
    die("Node " + out + " is too old to run TypeScript directly. Run: pkg upgrade nodejs")
flag = "" if (major, minor) >= (23, 6) else "--experimental-strip-types "

# ------------------------------------------------------------ 2. patch server files
say("Patch server files (idempotent)")
for f in ("server/src/index.ts", "server/src/bot.ts"):
    p = Path(f)
    t = p.read_text()
    n = t.replace("shared/protocol.js", "shared/protocol.ts")
    if n != t:
        p.write_text(n)
        print("patched import in " + f)

ts = json.loads(Path("server/tsconfig.json").read_text())
ts["compilerOptions"]["allowImportingTsExtensions"] = True
Path("server/tsconfig.json").write_text(json.dumps(ts, indent=2) + "\n")

pk = json.loads(Path("server/package.json").read_text())
pk["scripts"] = {
    "dev": "node --watch " + flag + "src/index.ts",
    "start": "node " + flag + "src/index.ts",
    "bot": "node " + flag + "src/bot.ts",
    "typecheck": "tsc --noEmit -p .",
}
Path("server/package.json").write_text(json.dumps(pk, indent=2) + "\n")
print("OK")

# ------------------------------------------------------------ 3. dependencies
say("Check dependencies")
if not Path("server/node_modules/ws").exists() or not Path("server/node_modules/typescript").exists():
    print("installing (a few minutes on first run)...")
    code, out = run("npm install --no-audit --no-fund", cwd="server", timeout=900)
    if code != 0:
        die("npm install failed", out)
print("OK")

# ------------------------------------------------------------ 4. typechecks
say("Typecheck server")
code, out = run("npm run typecheck", cwd="server")
if code != 0:
    die("server typecheck failed", out)
print("OK")

say("Typecheck game client (must stay clean)")
code, out = run("npx tsc --noEmit")
if code != 0:
    die("game typecheck failed", out)
print("OK")

# ------------------------------------------------------------ 5. start server
say("Start server")
run("pkill -f 'node .*src/index.ts'")
time.sleep(1)
logf = open(LOG, "w")
srv = subprocess.Popen("exec node " + flag + "src/index.ts", shell=True, cwd="server",
                       stdout=logf, stderr=subprocess.STDOUT, start_new_session=True)


def stop_server():
    try:
        os.killpg(srv.pid, signal.SIGTERM)
    except Exception:
        pass


ready = False
for _ in range(60):
    if srv.poll() is not None:
        break
    try:
        urllib.request.urlopen(BASE + "/health", timeout=1)
        ready = True
        break
    except Exception:
        time.sleep(0.5)
if not ready:
    stop_server()
    die("server did not start. Its own output is below.", LOG.read_text())
print("server is up")

# ------------------------------------------------------------ 6. tests
results = []


def check(name, cond):
    results.append((name, bool(cond)))
    print(("PASS  " if cond else "FAIL  ") + name)


say("API tests")
user = "t" + str(int(time.time()) % 10**9)
pw = "secret123"
s, b = http("GET", "/health")
check("health endpoint", s == 200 and b.get("ok") is True)
s, b = http("POST", "/auth/register", {"username": "x", "password": pw})
check("rejects invalid username", s == 400)
s, b = http("POST", "/auth/register", {"username": user, "password": "123"})
check("rejects short password", s == 400)
s, b = http("POST", "/auth/register", {"username": user, "password": pw})
token = b.get("token", "")
check("register works", s == 201 and token)
s, b = http("POST", "/auth/register", {"username": user, "password": pw})
check("duplicate username refused", s == 409)
s, b = http("POST", "/auth/login", {"username": user, "password": "wrongpass"})
check("wrong password refused", s == 401)
s, b = http("POST", "/auth/login", {"username": user, "password": pw})
check("login works", s == 200 and b.get("token"))
s, b = http("GET", "/profile")
check("profile needs a token", s == 401)
s, b = http("GET", "/profile", token="garbage.1.2")
check("forged token refused", s == 401)
s, b = http("PUT", "/profile", {"profile": {"coins": 42, "best": 1234}}, token)
check("profile save works", s == 200)
s, b = http("GET", "/profile", token=token)
check("profile persists", s == 200 and b.get("profile", {}).get("coins") == 42)
s, b = http("PUT", "/profile", {"profile": "not-an-object"}, token)
check("bad profile refused", s == 400)

say("Multiplayer test: 2 bots, one tries to cheat with 100x speed")
code, out = run("node " + flag + "src/bot.ts", cwd="server", timeout=60)
print(out[-800:])
check("authoritative movement and anti-cheat", code == 0 and "BOT TEST: PASS" in out)

stop_server()

failed = [n for n, ok in results if not ok]
print("\n" + str(len(results) - len(failed)) + "/" + str(len(results)) + " checks passed")
if failed:
    die("these checks failed: " + ", ".join(failed))

# ------------------------------------------------------------ 7. commit
say("Commit and push")
run("git add server shared src/net net-test.html .gitignore tools")
code, out = run('git commit -m "feat(server): authoritative lobby, auth, profile API, tests"')
print(out[:200])
code, out = run("git push")
print(out[-250:])

print("""
DONE. Everything above passed on THIS phone.

Run the server (keep this session open):
  cd ~/sky-runner/server && npm start

Run the client (a second Termux session):
  cd ~/sky-runner && npm run dev -- --host

Then on two phones (same Wi-Fi) open in Chrome:
  http://<your-wifi-ip>:5173/net-test.html
Use a different username on each phone.
""")
