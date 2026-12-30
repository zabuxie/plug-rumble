"""Serve exactly the playable build, on the loopback adapter only."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ADDRESS = ('127.0.0.1', 8941)
BUILD = Path(__file__).with_name('index.html')


class Booth(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path not in ('/', '/index.html'):
            self.send_error(404)
            return
        content = BUILD.read_bytes()
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(content)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Content-Security-Policy',
                         "default-src 'none'; script-src 'unsafe-inline'; "
                         "style-src 'unsafe-inline'; img-src data:; base-uri 'none'; "
                         "frame-ancestors 'none'; form-action 'none'")
        self.end_headers()
        self.wfile.write(content)

    def log_message(self, _format_string, *args):
        pass


if __name__ == '__main__':
    with ThreadingHTTPServer(ADDRESS, Booth) as server:
        print('Open http://127.0.0.1:8941/ in your browser. Press Ctrl+C here to stop.', flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
