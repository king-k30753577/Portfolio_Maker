#!/usr/bin/env python3
"""
Portfolio Maker - Local Web Server
===================================
A simple HTTP server that serves the Portfolio Builder web application.
No external dependencies required — uses only Python's standard library.

How it works:
1. Creates an HTTP server on localhost (default port 8000).
2. Serves static files from the 'public/' folder in this project directory.
3. Automatically opens the builder page in your default web browser when started.

Run:
    python main.py

Or specify a custom port:
    python main.py 9000
"""

import http.server
import socketserver
import os
import webbrowser
import sys
from pathlib import Path

# Resolve the directory where this script lives
SCRIPT_DIR = Path(__file__).resolve().parent
PUBLIC_DIR = SCRIPT_DIR / "public"

# Default port and host
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
HOST = "127.0.0.1"


def setup_server():
    """Configure and return the HTTP request handler."""
    # Change to the public directory so it becomes the document root
    os.chdir(PUBLIC_DIR)

    # Create a handler that serves static files with appropriate MIME types
    Handler = http.server.SimpleHTTPRequestHandler

    # Override to set correct content type for HTML, CSS, JS, and images
    original_end_headers = Handler.end_headers

    def end_headers_with_types(self):
        # Send Cache-Control header for fresh loading during development
        self.send_header("Cache-Control", "no-cache")
        original_end_headers(self)

    Handler.end_headers = end_headers_with_types

    # Wrap with TCPServer to allow reusing the address immediately after shutdown
    class ReusableTCPServer(socketserver.TCPServer):
        allow_reuse_address = True

    return Handler, ReusableTCPServer


def main():
    """Start the server and open the browser."""
    print(f"📁 Serving files from: {PUBLIC_DIR}")

    # Verify the public folder exists and contains our files
    index_file = PUBLIC_DIR / "index.html"
    if not index_file.exists():
        print(f"❌ Error: {index_file} not found! Make sure you're running from the portfolio_maker/ folder.")
        sys.exit(1)

    Handler, ServerClass = setup_server()

    try:
        with ServerClass((HOST, PORT), Handler) as httpd:
            url = f"http://{HOST}:{PORT}"
            print(f"✅ Portfolio Maker is running at: {url}")
            print(f"   Press Ctrl+C to stop the server.\n")

            # Open the builder page in the default web browser
            webbrowser.open(url)

            # Start serving requests (blocks until interrupted)
            httpd.serve_forever()

    except KeyboardInterrupt:
        print("\n👋 Server stopped.")
    except OSError as e:
        if "Address already in use" in str(e):
            print(f"❌ Port {PORT} is already in use. Try another port:")
            print(f"   python main.py 9001")
        else:
            print(f"❌ Network error: {e}")
        sys.exit(1)


if __name__ == "__main__":
    main()
