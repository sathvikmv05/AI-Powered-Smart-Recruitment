"""
Production WSGI entry point for Smart Hiring System Backend
Used by Gunicorn, uWSGI, Render, Railway, AWS, etc.
"""

import sys
from pathlib import Path

# Ensure root directory is on the python search path
root_dir = Path(__file__).resolve().parent.parent
if str(root_dir) not in sys.path:
    sys.path.insert(0, str(root_dir))

from backend.app import create_app

app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
