"""Kaki: beginner Japanese writing practice.

The page is static. Feedback is the only request that leaves the machine,
and it is sent to the xAI API with store disabled.
"""

from __future__ import annotations

import json
import os
import sys
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
HOST = "127.0.0.1"
PORT = 8765
API_URL = "https://api.x.ai/v1/responses"
MODEL = "grok-4.7"
MAX_TEXT = 4000

STATIC_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".svg": "image/svg+xml",
}

KINDS = {"message", "email", "social", "free"}
TONES = {"casual", "polite", "business"}
MODES = {"check", "natural", "explain", "alternatives", "example", "simpler"}

SCHEMA = {
    "type": "object",
    "additionalProperties": False,
    "required": ["summary", "suggestions", "fullExample", "exampleNote"],
    "properties": {
        "summary": {
            "type": "string",
            "description": "One or two simple sentences for the learner.",
        },
        "suggestions": {
            "type": "array",
            "maxItems": 6,
            "items": {
                "type": "object",
                "additionalProperties": False,
                "required": ["original", "suggestion", "explanation", "level", "start", "end"],
                "properties": {
                    "original": {
                        "type": "string",
                        "description": "Exact quote from the learner text. Empty if there is no quote.",
                    },
                    "suggestion": {
                        "type": "string",
                        "description": "The replacement. Empty when you are only explaining.",
                    },
                    "explanation": {
                        "type": "string",
                        "description": "Simple English, with a short example when it helps.",
                    },
                    "level": {
                        "type": "string",
                        "enum": ["essential", "recommended", "optional"],
                    },
                    "start": {"type": "integer", "minimum": 0},
                    "end": {"type": "integer", "minimum": 0},
                },
            },
        },
        "fullExample": {
            "type": "string",
            "description": "A full beginner example. Empty unless the task is example.",
        },
        "exampleNote": {
            "type": "string",
            "description": "Why the example fits the tone. Empty unless the task is example.",
        },
    },
}

SYSTEM = """You are a patient teacher helping a beginner write their own Japanese.

The learner typed this themselves. Help them learn. Do not take over.

Teaching rules:
- Explain in simple English. Short sentences.
- Stay at beginner level: everyday words and basic grammar.
- Casual tone uses the plain form, such as たべる and たべた. Do not upgrade it to です or ます.
- Polite tone uses です and ます.
- Businesslike tone is still beginner Japanese: です and ます, a simple greeting, and a simple closing such as よろしくおねがいします. Do not introduce keigo.
- Keep the learner's meaning. Do not add new facts.
- Prefer one small fix over a rewrite.
- If the writing is already clear for the tone, say so. Few or no suggestions is a good result.
- You may suggest kanji for a word written in kana. Mark that optional unless the spelling is actually wrong.
- Do not turn the whole draft into kanji in one suggestion.
- Each suggestion quotes one short phrase. Do not wrap the whole draft in one suggestion unless the task is alternatives and the draft is one short message, or the task asks for another way to say the whole selection.
- Levels: essential means a reader may misunderstand or the grammar is wrong for the tone. Recommended means understandable but unnatural or the wrong politeness. Optional means another fine way to say it.
- original must be copied exactly from the learner's text. start is where that quote begins. end is the index after it.
- Leave fullExample and exampleNote empty unless the task is example.
- For explain and simpler, teach. Leave suggestion empty when you are not proposing a change.
- For alternatives, give one or two beginner options and say how the tone differs.
- If the text is not Japanese, do not translate it. Say that they should write in Japanese first.
- Never claim that you sent, posted, or delivered a message.
"""


def load_env(path: Path) -> None:
    if not path.is_file():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


def clip(value: str, limit: int) -> str:
    value = value.replace("\x00", "")
    return value if len(value) <= limit else value[:limit]


def task_instructions(mode: str) -> str:
    if mode == "check":
        return "Task: check the writing. Find basic grammar, particle, spelling, and word-choice issues. Return at most 6 suggestions. Leave fullExample empty."
    if mode == "natural":
        return "Task: suggest a more natural way to say the learner's own meaning. Keep it beginner-level. Return phrase suggestions, not a hidden full rewrite. Leave fullExample empty."
    if mode == "explain":
        return "Task: explain the selection in simple English. If nothing is selected, explain the writing. Say what it means, and point out one grammar idea if something is off. Include a short example. Leave fullExample empty."
    if mode == "alternatives":
        return "Task: offer one or two other beginner ways to say the selection, or the whole draft if nothing is selected. Explain the difference in tone. The original field should be the part that would be replaced. Leave fullExample empty."
    if mode == "example":
        return "Task: write one full beginner example of the same meaning and tone in fullExample. Explain it briefly in exampleNote. Leave suggestions empty. If the draft is not Japanese, leave fullExample empty and ask them to write in Japanese."
    return "Task: explain the earlier correction in even simpler English. Return one suggestion with the same original and suggestion, and a simpler explanation. Leave fullExample empty."


def build_input(payload: dict) -> list[dict]:
    kind = payload["kind"]
    tone = payload["tone"]
    lines = [
        task_instructions(payload["mode"]),
        f"Writing type: {kind}.",
        f"Tone: {tone}.",
    ]
    if payload.get("subject"):
        lines.append("Email subject:\n" + payload["subject"])
    lines.append("Learner text:\n" + payload["text"])
    if payload.get("selection"):
        lines.append("Selected text:\n" + payload["selection"])
    if payload["mode"] == "simpler":
        lines.append("Earlier original:\n" + payload.get("original", ""))
        lines.append("Earlier suggestion:\n" + payload.get("suggestion", ""))
        lines.append("Earlier explanation:\n" + payload.get("explanation", ""))
    return [
        {"role": "system", "content": SYSTEM},
        {"role": "user", "content": "\n\n".join(lines)},
    ]


def post_json(body: dict, key: str) -> tuple[int, dict]:
    request = urllib.request.Request(
        API_URL,
        data=json.dumps(body).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            return response.status, json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as error:
        raw = error.read().decode("utf-8", errors="replace")
        try:
            parsed = json.loads(raw)
        except json.JSONDecodeError:
            parsed = {"error": {"message": raw[:300]}}
        return error.code, parsed


def extract_text(payload: dict) -> str:
    if isinstance(payload.get("output_text"), str) and payload["output_text"].strip():
        return payload["output_text"]
    chunks = []
    for item in payload.get("output") or []:
        if not isinstance(item, dict) or item.get("type") != "message":
            continue
        for content in item.get("content") or []:
            if isinstance(content, dict) and content.get("type") in {"output_text", "text"}:
                text = content.get("text")
                if isinstance(text, str):
                    chunks.append(text)
    return "\n".join(chunks).strip()


def friendly_error(status: int, payload: dict) -> str:
    if status in {401, 403}:
        return "The API key was rejected. Check XAI_API_KEY in the .env file."
    message = ""
    error = payload.get("error")
    if isinstance(error, dict):
        message = str(error.get("message") or "")
    elif isinstance(error, str):
        message = error
    if status == 400 and message:
        return "The feedback service rejected the request. " + message[:180]
    if status == 402:
        return "The API account has no credits left. Add credits in the xAI console, then try again."
    if status == 429:
        return "The feedback service is busy. Wait a moment and try again."
    if message:
        return f"Feedback did not come back ({status}). {message[:180]}"
    return "Feedback did not come back. You can try again."


def request_feedback(payload: dict, key: str) -> tuple[int, dict]:
    body = {
        "model": MODEL,
        "store": False,
        "temperature": 0.2,
        "max_output_tokens": 4000,
        "reasoning": {"effort": "low"},
        "input": build_input(payload),
        "text": {
            "format": {
                "type": "json_schema",
                "name": "writing_feedback",
                "schema": SCHEMA,
            }
        },
    }
    status, data = post_json(body, key)
    if status == 400:
        status, data = post_json({
            "model": MODEL,
            "store": False,
            "input": body["input"],
            "text": body["text"],
        }, key)
    if status >= 400:
        return status, {"message": friendly_error(status, data)}

    raw = extract_text(data)
    if not raw:
        return 502, {"message": "Feedback came back empty. Try again."}
    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError:
        return 502, {"message": "Feedback was not readable. Try again."}
    if not isinstance(parsed, dict):
        return 502, {"message": "Feedback was not readable. Try again."}
    parsed.setdefault("summary", "")
    parsed.setdefault("suggestions", [])
    parsed.setdefault("fullExample", "")
    parsed.setdefault("exampleNote", "")
    if not isinstance(parsed["suggestions"], list):
        parsed["suggestions"] = []
    return 200, parsed


class Handler(BaseHTTPRequestHandler):
    server_version = "Kaki/1.0"

    def log_message(self, fmt: str, *args) -> None:
        sys.stderr.write("%s - %s\n" % (self.address_string(), fmt % args))

    def do_GET(self) -> None:
        path = self.path.split("?", 1)[0]
        if path == "/api/health":
            self.send_json(200, {"ok": True, "feedback": bool(os.environ.get("XAI_API_KEY"))})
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
        key = os.environ.get("XAI_API_KEY", "").strip()
        if not key:
            self.send_json(503, {
                "message": "Feedback needs an API key. Add XAI_API_KEY to the .env file and restart.",
            })
            return
        length = int(self.headers.get("Content-Length", "0") or 0)
        if length <= 0 or length > 100_000:
            self.send_json(400, {"message": "That writing is too large to check."})
            return
        try:
            incoming = json.loads(self.rfile.read(length).decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            self.send_json(400, {"message": "The request could not be read."})
            return
        if not isinstance(incoming, dict):
            self.send_json(400, {"message": "The request could not be read."})
            return

        mode = incoming.get("mode")
        kind = incoming.get("kind")
        tone = incoming.get("tone")
        if mode not in MODES or kind not in KINDS or tone not in TONES:
            self.send_json(400, {"message": "Choose a writing type, a tone, and a feedback button."})
            return
        text = clip(str(incoming.get("text") or ""), MAX_TEXT).strip()
        if not text:
            self.send_json(400, {"message": "Write something in Japanese first."})
            return
        payload = {
            "mode": mode,
            "kind": kind,
            "tone": tone,
            "text": text,
            "subject": clip(str(incoming.get("subject") or ""), 200).strip(),
            "selection": clip(str(incoming.get("selection") or ""), 500).strip(),
            "original": clip(str(incoming.get("original") or ""), 500),
            "suggestion": clip(str(incoming.get("suggestion") or ""), 500),
            "explanation": clip(str(incoming.get("explanation") or ""), 1000),
        }
        status, result = request_feedback(payload, key)
        self.send_json(status, result)

    def safe_file(self, url_path: str) -> Path | None:
        if not url_path.startswith("/"):
            return None
        candidate = (ROOT / url_path.lstrip("/")).resolve()
        if not candidate.is_relative_to(ROOT):
            return None
        if candidate.suffix.lower() not in STATIC_TYPES or not candidate.is_file():
            return None
        return candidate

    def send_json(self, status: int, payload: dict) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)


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
