"""Vercel route: POST /api/feedback."""

from __future__ import annotations

import sys
from http.server import BaseHTTPRequestHandler
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from feedback_api import handle_feedback, read_request_body, write_json


class handler(BaseHTTPRequestHandler):
    def do_POST(self) -> None:
        status, incoming = read_request_body(self)
        if status is not None:
            write_json(self, status, incoming)
            return
        code, payload = handle_feedback(incoming)
        write_json(self, code, payload)

    def do_GET(self) -> None:
        write_json(self, 405, {"message": "Use a feedback button in Kaki to check your writing."})
