#!/usr/bin/env python3
"""
ASCII Christmas Tree - animated Christmas website
Pure Python (standard library only). No pip install needed.

Run locally / on Render / Railway / Fly.io:
    python app.py
Then open:
    http://localhost:8000

PythonAnywhere / cPanel (Passenger):
    Use the included wsgi.py / passenger_wsgi.py entry points.

Features served by Python:
    GET  /              the Christmas page
    GET  /api/gifts     Santa's surprise gift list (JSON)
    GET  /api/wishes    everyone's Christmas wishes (JSON)
    POST /api/wishes    add a wish  {"name": "...", "wish": "..."}
    GET  /health        health check
"""

import json
import mimetypes
import os
import random
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"
TEMPLATE_FILE = BASE_DIR / "templates" / "home.jinja"
WISHES_FILE = BASE_DIR / "data" / "wishes.json"

GIFTS = [
    {"name": "Toy Train", "emoji": "🚂", "message": "Choo choo! A shiny red toy train for you!"},
    {"name": "Teddy Bear", "emoji": "🧸", "message": "A soft cuddly teddy bear, full of hugs!"},
    {"name": "Candy Box", "emoji": "🍬", "message": "Sweet candies from the North Pole!"},
    {"name": "Story Book", "emoji": "📖", "message": "A magical Christmas story book!"},
    {"name": "Toy Rocket", "emoji": "🚀", "message": "Zoom! A rocket that flies to the moon!"},
    {"name": "Chocolate Cake", "emoji": "🍰", "message": "Yummy chocolate cake, baked by Mrs. Claus!"},
    {"name": "Snow Globe", "emoji": "🔮", "message": "Shake it and watch the snow fall inside!"},
    {"name": "Bicycle Bell", "emoji": "🔔", "message": "Ring ring! Santa's own jingle bell!"},
]

_lock = threading.Lock()
_memory_wishes = [
    {"name": "Santa", "wish": "Merry Christmas to everyone! Ho ho ho!"},
]


def load_wishes():
    try:
        data = json.loads(WISHES_FILE.read_text(encoding="utf-8"))
        if isinstance(data, list) and data:
            return data
    except (OSError, ValueError):
        pass
    return list(_memory_wishes)


def save_wishes(wishes):
    _memory_wishes[:] = wishes
    try:
        WISHES_FILE.parent.mkdir(parents=True, exist_ok=True)
        WISHES_FILE.write_text(
            json.dumps(wishes, ensure_ascii=False, indent=2), encoding="utf-8"
        )
    except OSError:
        pass  # read-only hosting: wishes still work from memory


def json_bytes(data):
    return json.dumps(data, ensure_ascii=False).encode("utf-8")


def route_request(method: str, path: str, body: bytes = b""):
    """Return (status, content_type, body_bytes)."""
    route = unquote(urlparse(path).path)

    if method == "GET" and route in ("/", "/index.html"):
        return 200, "text/html; charset=utf-8", TEMPLATE_FILE.read_bytes()

    if method == "GET" and route == "/api/gifts":
        return 200, "application/json; charset=utf-8", json_bytes({"gifts": GIFTS})

    if method == "GET" and route == "/api/gift":
        return 200, "application/json; charset=utf-8", json_bytes(random.choice(GIFTS))

    if method == "GET" and route == "/api/wishes":
        with _lock:
            wishes = load_wishes()
        return 200, "application/json; charset=utf-8", json_bytes({"wishes": wishes})

    if method == "POST" and route == "/api/wishes":
        try:
            data = json.loads(body.decode("utf-8") or "{}")
        except ValueError:
            data = {}
        name = str(data.get("name", "")).strip()[:40]
        wish = str(data.get("wish", "")).strip()[:160]
        if not name or not wish:
            return 400, "application/json; charset=utf-8", json_bytes(
                {"error": "Name and wish both lagbe!"}
            )
        with _lock:
            wishes = load_wishes()
            wishes.append({"name": name, "wish": wish})
            wishes = wishes[-60:]  # keep the wall tidy
            save_wishes(wishes)
        return 201, "application/json; charset=utf-8", json_bytes(
            {"ok": True, "wishes": wishes}
        )

    if method == "GET" and route == "/health":
        return 200, "application/json; charset=utf-8", json_bytes(
            {"status": "ok", "app": "ASCII Christmas Tree"}
        )

    if method == "GET" and route.startswith("/static/"):
        candidate = (STATIC_DIR / route.removeprefix("/static/")).resolve()
        if STATIC_DIR.resolve() in candidate.parents and candidate.is_file():
            content_type, _ = mimetypes.guess_type(candidate.name)
            if candidate.suffix == ".css":
                content_type = "text/css; charset=utf-8"
            elif candidate.suffix == ".js":
                content_type = "text/javascript; charset=utf-8"
            return 200, content_type or "application/octet-stream", candidate.read_bytes()

    if route == "/favicon.ico":
        return 204, "image/x-icon", b""

    return 404, "application/json; charset=utf-8", json_bytes(
        {"error": "Not found", "path": route}
    )


# ----------------------------------------------------------------------
# WSGI entry point (PythonAnywhere, cPanel/Passenger, gunicorn, uWSGI...)
# ----------------------------------------------------------------------
def application(environ, start_response):
    try:
        length = int(environ.get("CONTENT_LENGTH") or 0)
    except ValueError:
        length = 0
    body = environ["wsgi.input"].read(length) if length else b""
    status, content_type, payload = route_request(
        environ.get("REQUEST_METHOD", "GET"), environ.get("PATH_INFO", "/"), body
    )
    status_line = {
        200: "200 OK", 201: "201 Created", 204: "204 No Content",
        400: "400 Bad Request", 404: "404 Not Found",
    }[status]
    start_response(status_line, [
        ("Content-Type", content_type),
        ("Content-Length", str(len(payload))),
        ("Cache-Control", "no-cache"),
    ])
    return [payload]


# ----------------------------------------------------------------------
# Built-in server (local run + hosts that run `python app.py`)
# ----------------------------------------------------------------------
class ChristmasHandler(BaseHTTPRequestHandler):
    server_version = "AsciiChristmas/1.0"

    def log_message(self, format, *args):  # noqa: A002 - stdlib signature
        print(f"  {self.command} {self.path}")

    def _handle(self, method):
        try:
            length = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            length = 0
        body = self.rfile.read(length) if length else b""
        status, content_type, payload = route_request(method, self.path, body)
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        self.wfile.write(payload)

    def do_GET(self):
        self._handle("GET")

    def do_POST(self):
        self._handle("POST")


def main():
    port = int(os.environ.get("PORT", "8000"))
    host = os.environ.get("HOST", "0.0.0.0")
    server = ThreadingHTTPServer((host, port), ChristmasHandler)
    print("=" * 54)
    print("  ASCII Christmas Tree is running! Ho ho ho!")
    print(f"  Open in your browser:  http://localhost:{port}")
    print("  Press Ctrl+C to stop.")
    print("=" * 54)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nMerry Christmas! Bye bye!")
        server.shutdown()


if __name__ == "__main__":
    main()
