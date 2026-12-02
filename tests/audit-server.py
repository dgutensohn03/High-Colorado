"""Local CI server that can simulate a real transport outage."""
import os
import socket
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

marker = Path(os.environ.get("AUDIT_OFFLINE_MARKER", "/tmp/hc-offline"))

class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if marker.exists():
            self.close_connection = True
            try:
                self.connection.shutdown(socket.SHUT_RDWR)
            except OSError:
                pass
            self.connection.close()
            return
        super().do_GET()

if __name__ == "__main__":
    os.chdir("/tmp/hc-site")
    ThreadingHTTPServer(("127.0.0.1", 4173), Handler).serve_forever()
