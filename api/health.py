"""Vercel route: GET /api/health."""

from __future__ import annotations

import sys
from http.server import BaseHTTPRequestHandler
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from feedback_api import health_status, write_json


class handler(BaseHTTPRequestHandler):
    def do_GET(self) -> None:
        write_json(self, 200, health_status())

    def do_POST(self) -> None:
        write_json(self, 405, {"message": "Health is a GET request."})
