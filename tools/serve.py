"""开发用静态服务器：禁用缓存，ES 模块改一次刷一次。

python 自带的 http.server 不发 Cache-Control，浏览器会按 Last-Modified
做启发式缓存，模块文件改了也拿不到新的，白白多跑好几轮。
"""

import functools
import http.server
import os
import sys

ROOT = sys.argv[1] if len(sys.argv) > 1 else os.getcwd()
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8780


class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()

    def log_message(self, fmt, *args):
        pass


handler = functools.partial(NoCache, directory=ROOT)
with http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler) as httpd:
    print("serving %s on %d" % (ROOT, PORT), flush=True)
    httpd.serve_forever()
