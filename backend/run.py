import sys
from pathlib import Path

# Add project root to sys.path
root_dir = Path(__file__).resolve().parent.parent
if str(root_dir) not in sys.path:
    sys.path.insert(0, str(root_dir))

from backend.app import create_app
from backend.config import Config

app = create_app()

if __name__ == "__main__":
    print(f"Starting Smart Hiring System backend server on port {Config.PORT}...")
    print(f"MongoDB URI: {Config.MONGO_URI}")
    print(f"Uploads directory: {Config.UPLOAD_FOLDER}")
    app.run(host="0.0.0.0", port=Config.PORT, debug=False, use_reloader=False)
