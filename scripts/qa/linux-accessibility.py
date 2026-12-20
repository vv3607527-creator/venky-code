"""Open the workspace dialog through the real app's AT-SPI controls on X11."""
import os
import time

import pyatspi

if os.environ.get("RUNNER_ENVIRONMENT") != "github-hosted":
    raise SystemExit("Requires a disposable standard GitHub runner")

def descendants(root):
    pending = [root]
    while pending:
        node = pending.pop()
        yield node
        try:
            pending.extend(child for child in node if child is not None)
        except (LookupError, RuntimeError):
            continue

desktop = pyatspi.Registry.getDesktop(0)
deadline = time.monotonic() + 12
launched = False
while time.monotonic() < deadline:
    windows = [
        node for node in descendants(desktop)
        if node.getRole() == pyatspi.ROLE_FRAME and node.name == "VENKY Code"
    ]
    if len(windows) != 1:
        time.sleep(0.5)
        continue
    for node in descendants(windows[0]):
        state = node.getState()
        if not state.contains(pyatspi.STATE_SHOWING):
            continue
        if node.name == "Project folder" and node.getRole() in (pyatspi.ROLE_ENTRY, pyatspi.ROLE_TEXT):
            print("Native AT-SPI project folder field is visible")
            raise SystemExit(0)
        if not launched and node.name == "Open project" and node.getRole() == pyatspi.ROLE_PUSH_BUTTON:
            action = node.queryAction()
            if action.nActions and action.doAction(0):
                launched = True
                break
    time.sleep(0.5)
raise SystemExit("The owned VENKY Code frame exposed no ready project folder field")
