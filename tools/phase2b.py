import os, sys, signal, subprocess, time, urllib.request
from pathlib import Path

os.chdir(Path.home() / "sky-runner")

def run(cmd, cwd=None, timeout=120):
    r = subprocess.run(cmd, shell=True, capture_output=True, text=True, cwd=cwd, timeout=timeout)
    return r.returncode, (r.stdout + r.stderr).strip()

def patch(path, pairs):
    p = Path(path)
    t = p.read_text()
    for a, b in pairs:
        t = t.replace(a, b)
    p.write_text(t)

print("==> Node:", run("node --version")[1])

print("==> Patch server files for native TypeScript")
for f in ("server/src/index.ts", "server/src/bot.ts"):
    patch(f, [("shared/protocol.js", "shared/protocol.ts")])
patch("server/tsconfig.json", [('"noEmit": true,', '"noEmit": true,\n    "allowImportingTsExtensions": true,')])
patch("server/package.json", [
    ("tsx watch src/index.ts", "node --watch src/index.ts"),
    ('"start": "tsx src/index.ts"', '"start": "node src/index.ts"'),
    ('"bot": "tsx src/bot.ts"', '"bot": "node src/bot.ts"'),
])

print("==> Typecheck server")
code, out = run("npm run typecheck", cwd="server")
if code != 0:
    sys.exit("FAILED typecheck:\n" + out[-1500:])
print("OK")

print("==> Typecheck game client")
code, out = run("npx tsc --noEmit")
if code != 0:
    sys.exit("FAILED client typecheck:\n" + out[-1500:])
print("OK")

print("==> Self-test: server + 2 bots (one tries to cheat)")
srv = subprocess.Popen("exec node src/index.ts", shell=True, cwd="server",
                       stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
                       start_new_session=True)
ready = False
for _ in range(60):
    if srv.poll() is not None:
        break
    try:
        urllib.request.urlopen("http://127.0.0.1:8787/health", timeout=1)
        ready = True
        break
    except Exception:
        time.sleep(0.5)
if not ready:
    try: os.killpg(srv.pid, signal.SIGTERM)
    except Exception: pass
    try: log = srv.communicate(timeout=5)[0]
    except Exception: log = ""
    sys.exit("FAILED: server did not start. Its output:\n" + log[-2000:])

code, out = run("node src/bot.ts", cwd="server", timeout=60)
try: os.killpg(srv.pid, signal.SIGTERM)
except Exception: pass
print(out[-1500:])
if code != 0 or "BOT TEST: PASS" not in out:
    sys.exit("FAILED: bot test did not pass")

print("==> Commit and push")
run("git add server shared src/net net-test.html .gitignore tools")
print(run('git commit -m "feat(server): authoritative lobby, auth, profile API, bot test"')[1][:200])
print(run("git push")[1][-250:])
print("\nDONE. Run the server: cd ~/sky-runner/server && npm start")
