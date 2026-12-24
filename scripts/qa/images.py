"""Inspect only scoped fixture GitHub Actions images inside a disposable hosted runner."""
import io
import os
import re
import subprocess
from pathlib import Path
from PIL import Image, ImageStat

root = Path("evidence")
assert os.getenv("RUNNER_ENVIRONMENT") == "github-hosted"
images = sorted(p for p in root.glob("*/*") if p.suffix in [".png", ".jpg"])
if not images:
    raise RuntimeError("Missing screenshots")
failures = []
rows = ["|Image|Dimensions|Luma range|Text indicators|", "|---|---|---|---|"]
# Only emit approved keywords. Never expose complete OCR output.
tokens = ["venky", "github", "sign in", "settings", "download", "privacy", "projects",
          "chat", "connect", "computers", "tasks", "search", "build", "code", "great work",
          "a calmer place", "inbox", "relay", "preferences", "continue", "configuration",
          "general", "appearance", "task", "allow", "approval", "simplewebauthn", "demo", "sign", "agent", "home screen", "terminal"]
for path in images:
    assert re.fullmatch(r"[A-Za-z0-9_.-]+", path.name)
    with Image.open(path) as image:
        image.load()
        w,h = image.size
        gray = image.convert("L")
        low,high = gray.getextrema()
        stddev = ImageStat.Stat(gray).stddev[0]
        if w < 320 or h < 320 or stddev < 4:
            failures.append(path.name+" is small or nearly blank")
        gray.thumbnail((1800,2200))
        buf = io.BytesIO()
        gray.save(buf, format="PNG")
        result = subprocess.run(["tesseract","stdin","stdout","--psm","11"],input=buf.getvalue(),
                                capture_output=True, check=True, timeout=55)
        words = " ".join(result.stdout.decode("utf8").lower().split())
        detected = [key for key in tokens if key in words]
        if re.search(r"keeps stopping|has stopped|isn.t responding|application error|unhandled exception|safari cannot open|safari can.t open", words):
            failures.append(path.name+" shows a possible error screen")
        rows.append(f"|{path.parent.name}/{path.name}|{w}×{h}|{low}–{high}|{', '.join(detected) or 'No expected phrase recognized'}|")
report = "\n".join(rows)
print(report)
with open(os.environ["GITHUB_STEP_SUMMARY"],"a") as summary:
    summary.write("## Automated screenshot checks\n"+report+"\n\nDimensions, luminance and OCR cannot establish precise UI correctness.\n")
if failures:
    raise RuntimeError(", ".join(failures))
