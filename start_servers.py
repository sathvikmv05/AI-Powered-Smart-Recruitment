import subprocess
import sys
import time
import os

root_dir = os.path.dirname(os.path.abspath(__file__))
python_exe = sys.executable
vite_cmd = os.path.join(root_dir, "node_modules", ".bin", "vite.cmd")

print(f"Using Python: {python_exe}")
print(f"Using Vite: {vite_cmd}")

creation_flags = 0
if sys.platform == "win32":
    creation_flags = subprocess.CREATE_NEW_PROCESS_GROUP

flask_proc = subprocess.Popen(
    [python_exe, "backend/run.py"],
    cwd=root_dir,
    creationflags=creation_flags
)

vite_proc = subprocess.Popen(
    [vite_cmd, "--host", "0.0.0.0", "--port", "5173"],
    cwd=root_dir,
    creationflags=creation_flags
)

print(f"Flask backend started (PID: {flask_proc.pid}) on http://127.0.0.1:5000")
print(f"Vite frontend started (PID: {vite_proc.pid}) on http://localhost:5173")

try:
    while True:
        time.sleep(2)
        if flask_proc.poll() is not None:
            print(f"Flask backend exited with code {flask_proc.returncode}. Restarting...")
            flask_proc = subprocess.Popen(
                [python_exe, "backend/run.py"],
                cwd=root_dir,
                creationflags=creation_flags
            )
        if vite_proc.poll() is not None:
            print(f"Vite frontend exited with code {vite_proc.returncode}. Restarting...")
            vite_proc = subprocess.Popen(
                [vite_cmd, "--host", "0.0.0.0", "--port", "5173"],
                cwd=root_dir,
                creationflags=creation_flags
            )
except (KeyboardInterrupt, SystemExit):
    print("Shutting down servers...")
    flask_proc.terminate()
    vite_proc.terminate()
