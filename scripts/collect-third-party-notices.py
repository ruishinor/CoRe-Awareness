"""Collect installed-package licence/notice evidence; not a distribution or legal audit."""
import hashlib
import json
import os
from pathlib import Path
import sys

root = Path("node_modules").resolve()
out = Path(sys.argv[1]).resolve()
if not root.is_dir() or out == root or root in out.parents:
    raise SystemExit("Expected frozen-installed node_modules and separate output directory")
out.mkdir(parents=True, exist_ok=False)
manifest = json.loads(Path("package.json").read_text(encoding="utf-8"))
direct = set(manifest.get("dependencies", {}))
dev = set(manifest.get("devDependencies", {}))
packages, errors, seen = [], [], set()
limit = 256 * 1024
total_limit = 32 * 1024 * 1024
total = 0

def inside(path):
    return path.resolve().is_relative_to(root)

def capture(package):
    global total
    real = package.resolve()
    if real in seen:
        return
    seen.add(real)
    label = str(package.relative_to(root))
    if not inside(package) or not (package / "package.json").is_file():
        errors.append({"path": label, "reason": "package outside inventory root or missing package.json"})
        return
    try:
        meta = json.loads((package / "package.json").read_text(encoding="utf-8"))
        name, version = meta["name"], meta["version"]
        if not isinstance(name, str) or not isinstance(version, str):
            raise ValueError("non-string package identity")
    except (OSError, ValueError, KeyError, UnicodeError) as exc:
        errors.append({"path": label, "reason": type(exc).__name__})
        return
    row = {"name": name, "version": version, "path": label,
           "relationship": "direct" if name in direct else "dev" if name in dev else "transitive-or-optional",
           "declared_license": meta.get("license", meta.get("licenses")),
           "notices": [], "skipped": []}
    index = len(packages)
    for item in sorted(package.iterdir()):
        if not item.name.upper().startswith(("LICENSE", "LICENCE", "COPYING", "NOTICE", "COPYRIGHT")):
            continue
        if not item.is_file() or not inside(item):
            row["skipped"].append({"name": item.name, "reason": "non-file or external link"})
            continue
        size = item.stat().st_size
        if size > limit or total + size > total_limit:
            row["skipped"].append({"name": item.name, "reason": "size limit", "bytes": size})
            continue
        data = item.read_bytes()
        target = Path("notices") / f"{index:04d}-{len(row['notices']):02d}.txt"
        (out / target).parent.mkdir(exist_ok=True)
        (out / target).write_bytes(data)
        total += len(data)
        row["notices"].append({"name": item.name, "file": str(target),
                               "sha256": hashlib.sha256(data).hexdigest(), "bytes": len(data)})
    packages.append(row)

# Handle flat and isolated Bun layouts without following arbitrary symlink trees.
# A nested package directory qualifies only under node_modules or a scoped package directory.
for current, dirs, _ in os.walk(root, followlinks=False):
    dirs.sort()
    parent = Path(current)
    if parent.name == "node_modules":
        for name in dirs:
            candidate = parent / name
            if name.startswith("."):
                continue
            if name.startswith("@"):
                if inside(candidate):
                    for child in sorted(candidate.iterdir()):
                        if child.is_dir():
                            capture(child)
            else:
                capture(candidate)

found = {row["name"] for row in packages}
report = {
    "scope": "Installed package-root notice files after frozen install; not actual bundle membership, complete redistribution notices, Android dependencies or licence compliance.",
    "source_revision": os.environ.get("GITHUB_SHA"),
    "packages": sorted(packages, key=lambda row: (row["name"], row["version"], row["path"])),
    "missing_direct_or_dev": sorted((direct | dev) - found),
    "errors": errors,
}
(out / "inventory.json").write_text(json.dumps(report, indent=2, ensure_ascii=True) + "\n", encoding="utf-8")
print(json.dumps({
    "installed_package_roots": len(packages),
    "distinct_name_versions": len({(p["name"], p["version"]) for p in packages}),
    "notice_files": sum(len(p["notices"]) for p in packages),
    "notice_bytes": total,
    "no_root_notice": [p["name"] + "@" + p["version"] for p in packages if not p["notices"]],
    "missing_direct_or_dev": report["missing_direct_or_dev"],
    "skipped_or_error_count": len(errors) + sum(len(p["skipped"]) for p in packages),
}, ensure_ascii=True))
