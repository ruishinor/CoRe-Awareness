"""Bounded public history screen; report locations/families, never matched values.

Not a comprehensive secret scanner or binary/PII review.
"""
import re, subprocess, sys

def git(*args):
    return subprocess.check_output(["git", *args])

patterns = {
    "private-key-marker": re.compile(rb"-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----"),
    "provider-token-shape": re.compile(rb"\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|AIza[A-Za-z0-9_-]{35}|AKIA[A-Z0-9]{16}|sk-(?:proj-)?[A-Za-z0-9_-]{24,})\b"),
    "literal-credential-assignment": re.compile(rb"""(?:api[_-]?key|password|secret|access[_-]?token)\s*[:=]\s*["'][^"'\s]{12,}["']""", re.I),
    "credential-url": re.compile(rb"https?://[^/\s:@]+:[^/\s@]+@"),
}
objects = git("rev-list", "--objects", "--all").splitlines()
seen = set()
counts = {"text_blobs":0,"binary_blobs":0,"oversize_blobs":0,"candidate_blobs":0}
for row in objects:
    oid = row.split(b" ",1)[0].decode("ascii")
    if oid in seen:
        continue
    seen.add(oid)
    if git("cat-file","-t",oid).strip() != b"blob":
        continue
    if int(git("cat-file","-s",oid)) > 20 * 1024 * 1024:
        counts["oversize_blobs"] += 1
        continue
    data = git("cat-file","blob",oid)
    try:
        data.decode("utf-8")
        if b"\x00" in data:
            raise UnicodeError()
    except UnicodeError:
        counts["binary_blobs"] += 1
        continue
    counts["text_blobs"] += 1
    families = [name for name,p in patterns.items() if p.search(data)]
    if families:
        counts["candidate_blobs"] += 1
        print("Candidate",oid,",".join(families))
print("Reachable commits:", len(git("rev-list","--all").splitlines()))
print("Ref count:",len(git("for-each-ref","--format=%(refname)").splitlines()))
print("Screen totals:", counts)
print("Asset source reference paths (not content):")
result = subprocess.run(["git","grep","-l","-E","Paste_October_27|/assets/aistudio|\.aistudio","--","src","server","index.html","vite.config.ts"],capture_output=True,text=True)
if result.returncode not in (0,1):
    sys.exit("Asset reference check failed")
print(result.stdout.strip() or "No matching source references")
