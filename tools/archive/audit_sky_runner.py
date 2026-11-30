from pathlib import Path
import json

root = Path.cwd()
src = root / "src"

print("\n========== SKY RUNNER PROJECT AUDIT ==========")
print("Project:", root)

package = root / "package.json"

if package.exists():
    try:
        data = json.loads(package.read_text())
        print("\n--- PACKAGE INFORMATION ---")
        print(json.dumps(data, indent=2, ensure_ascii=False))
    except Exception as e:
        print("Package error:", e)
else:
    print("package.json NOT FOUND")

print("\n--- PROJECT FILES ---")

if src.exists():
    for file in sorted(src.rglob("*")):
        if file.is_file():
            print(file.relative_to(root), "-", file.stat().st_size, "bytes")
else:
    print("src directory NOT FOUND")

print("\n--- SOURCE CODE INSPECTION ---")

if src.exists():
    for file in sorted(src.rglob("*")):
        if file.is_file() and file.suffix in (".ts", ".tsx", ".js", ".css"):
            print("\n\n==========", file.relative_to(root), "==========")
            try:
                content = file.read_text(errors="replace")
                print(content[:12000])
                if len(content) > 12000:
                    print("\n[FILE TRUNCATED]")
            except Exception as e:
                print("Read error:", e)

print("\n========== AUDIT COMPLETE ==========")
print("No project files were modified.")
