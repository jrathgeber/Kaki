"""Kaki on this computer.

Serves the page and the same feedback routes Vercel serves from api/.
Run: py server.py
"""

from __future__ import annotations

import os
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from feedback_api import handle_feedback, health_status, load_env, read_request_body, write_json

ROOT = Path(__file__).resolve().parent
HOST = "127.0.0.1"
PORT = 8765

STATIC_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".svg": "image/svg+xml",
}


class Handler(BaseHTTPRequestHandler):
    server_version = "Kaki/1.0"

    def log_message(self, fmt: str, *args) -> None:
        sys.stderr.write("%s - %s\n" % (self.address_string(), fmt % args))

    def do_GET(self) -> None:
        path = self.path.split("?", 1)[0]
        if path == "/api/health":
            write_json(self, 200, health_status())
            return
        if path == "/":
            path = "/index.html"
        file_path = self.safe_file(path)
        if file_path is None:
            self.send_error(404)
            return
        content = file_path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", STATIC_TYPES[file_path.suffix.lower()])
        self.send_header("Content-Length", str(len(content)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        self.wfile.write(content)

    def do_POST(self) -> None:
        if self.path.split("?", 1)[0] != "/api/feedback":
            self.send_error(404)
            return
        status, incoming = read_request_body(self)
        if status is not None:
            write_json(self, status, incoming)
            return
        code, payload = handle_feedback(incoming)
        write_json(self, code, payload)

    def safe_file(self, url_path: str) -> Path | None:
        if not url_path.startswith("/"):
            return None
        candidate = (ROOT / url_path.lstrip("/")).resolve()
        if not candidate.is_relative_to(ROOT):
            return None
        if candidate.suffix.lower() not in STATIC_TYPES or not candidate.is_file():
            return None
        return candidate


def main() -> None:
    load_env(ROOT / ".env")
    server = None
    port = PORT
    for candidate in range(PORT, PORT + 10):
        try:
            server = ThreadingHTTPServer((HOST, candidate), Handler)
            port = candidate
            break
        except OSError:
            continue
    if server is None:
        print(f"Could not start. Ports {PORT}–{PORT + 9} are in use.")
        return
    key_state = "ready" if os.environ.get("XAI_API_KEY") else "not configured"
    print(f"Kaki is running at http://{HOST}:{port}")
    print(f"Feedback: {key_state}")
    if key_state != "ready":
        print("Add XAI_API_KEY to .env to turn on writing checks.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
