import os
import logging
from logging.handlers import RotatingFileHandler
from pathlib import Path
from flask import Flask
from env_utils import load_dotenv_file

load_dotenv_file()
from routes import register_routes
from security import configure_security


def create_app():
    app = Flask(__name__)
    log_path = Path(__file__).resolve().parent / "error_log"
    file_handler = RotatingFileHandler(log_path, maxBytes=2 * 1024 * 1024, backupCount=3, encoding="utf-8")
    file_handler.setLevel(logging.ERROR)
    file_handler.setFormatter(logging.Formatter("%(asctime)s %(levelname)s %(name)s: %(message)s"))
    app.logger.addHandler(file_handler)
    app.logger.setLevel(logging.ERROR)
    logging.getLogger("werkzeug").addHandler(file_handler)
    configure_security(app)
    app.config['PREFERRED_URL_SCHEME'] = 'https'
    register_routes(app)
    return app


# Running this file directly is the explicit local development entry point.
if __name__ == '__main__':
    os.environ.setdefault('APP_ENV', 'development')
app = create_app()

if __name__ == '__main__':
    app.run(port=5044, debug=os.getenv('FLASK_DEBUG') == '1')
