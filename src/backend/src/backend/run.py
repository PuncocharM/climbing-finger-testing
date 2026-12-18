import argparse
import logging
import threading
import time
import webbrowser

from config import Config
from server import app


def open_browser(port: int):
    time.sleep(1)
    webbrowser.open_new(f'http://localhost:{port}')


if __name__ == "__main__":
    import uvicorn

    logging.basicConfig(level=logging.INFO)

    ap = argparse.ArgumentParser()
    ap.add_argument("--port", default=Config.DEFAULT_PORT)
    ap.add_argument("--no-browser", action='store_true')
    args = vars(ap.parse_args())

    port = args['port']

    if not args['no_browser']:
        threading.Thread(target=open_browser, args=(port,)).start()

    uvicorn.run(app, host="0.0.0.0", port=port)
