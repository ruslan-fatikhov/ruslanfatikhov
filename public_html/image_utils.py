import hashlib
import io
import json
import os
import tempfile
import warnings
from pathlib import Path
from urllib.parse import unquote, urlsplit

from PIL import Image, ImageOps, UnidentifiedImageError

STATIC_DIR = Path(__file__).resolve().parent / 'static'
Image.MAX_IMAGE_PIXELS = 24_000_000
FORMATS = {'.jpg': 'JPEG', '.jpeg': 'JPEG', '.png': 'PNG', '.webp': 'WEBP', '.gif': 'GIF'}


def validate_image(uploaded, extension):
    raw = uploaded.read(12 * 1024 * 1024 + 1)
    if len(raw) > 12 * 1024 * 1024:
        raise ValueError('Изображение должно быть не больше 12 МБ')
    try:
        with warnings.catch_warnings():
            warnings.simplefilter('error', Image.DecompressionBombWarning)
            with Image.open(io.BytesIO(raw)) as img:
                if img.format != FORMATS.get(extension):
                    raise ValueError('Содержимое изображения не соответствует расширению')
                if img.width * img.height > Image.MAX_IMAGE_PIXELS:
                    raise ValueError('Изображение должно содержать не больше 24 млн пикселей')
                img.verify()
            with Image.open(io.BytesIO(raw)) as img:
                img.load()
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError, Image.DecompressionBombWarning) as exc:
        raise ValueError('Повреждённое или слишком большое изображение') from exc
    return raw


def thumbnail_path(filename, size=(640, 640), prepare=False):
    """Resolve an existing derivative; only explicit preparation may write files."""
    if not filename:
        return filename
    source = (STATIC_DIR / filename).resolve()
    if not source.is_relative_to(STATIC_DIR) or not source.is_file() or source.suffix.lower() not in FORMATS:
        return filename
    stat = source.stat()
    key = hashlib.sha256(f'{filename}:{stat.st_mtime_ns}:{stat.st_size}:{size}:q85-v2'.encode()).hexdigest()[:24]
    relative = f'img/thumbnails/{key}.webp'
    target = STATIC_DIR / relative
    if not target.exists():
        if not prepare:
            return filename
        target.parent.mkdir(parents=True, exist_ok=True)
        temporary = None
        try:
            with Image.open(source) as img:
                img = ImageOps.exif_transpose(img)
                img.thumbnail(size, Image.Resampling.LANCZOS)
                if img.mode not in ('RGB', 'RGBA'):
                    img = img.convert('RGBA' if 'transparency' in img.info else 'RGB')
                fd, temporary = tempfile.mkstemp(dir=target.parent, suffix='.webp')
                os.close(fd)
                img.save(temporary, 'WEBP', quality=85)
                os.replace(temporary, target)
        except (OSError, ValueError, Image.DecompressionBombError):
            return filename
        finally:
            if temporary and os.path.exists(temporary):
                os.unlink(temporary)
    return relative


def prepare_thumbnail(filename, size=(640, 640)):
    return thumbnail_path(filename, size=size, prepare=True)


RESPONSIVE_WIDTHS = (160, 320, 640, 960, 1440, 1920)


def responsive_image_record(filename):
    """Resolve the source and its fingerprinted metadata path."""
    if not filename:
        return None
    try:
        url = urlsplit(filename)
        if url.netloc or url.scheme:
            return None
        relative = unquote(url.path).removeprefix("/static/")
        if not relative.startswith("img/") or relative.startswith("img/thumbnails/"):
            return None
        source = (STATIC_DIR / relative).resolve()
        if not source.is_relative_to(STATIC_DIR) or source.suffix.lower() not in FORMATS:
            return None
        stat = source.stat()
    except (OSError, ValueError):
        return None
    key = hashlib.sha256(f"{relative}:{stat.st_mtime_ns}:{stat.st_size}:responsive-v1".encode()).hexdigest()[:24]
    return source, relative, STATIC_DIR / "img" / "thumbnails" / f"{key}.json"


def responsive_image_metadata(filename):
    """Read prepared variants without creating files."""
    record = responsive_image_record(filename)
    if record is None:
        return None
    try:
        return json.loads(record[2].read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None


def prepare_responsive_image(filename):
    record = responsive_image_record(filename)
    if record is None:
        return False
    source, relative, metadata = record
    if metadata.exists():
        return True
    try:
        with Image.open(source) as image:
            if getattr(image, "is_animated", False):
                return False
            width, height = image.size
            if image.getexif().get(274) in (5, 6, 7, 8):
                width, height = height, width
        candidates = []
        for candidate_width in sorted({min(width, target) for target in RESPONSIVE_WIDTHS}):
            if candidate_width == width:
                candidates.append((width, relative))
                continue
            candidate = prepare_thumbnail(relative, size=(candidate_width, height))
            if candidate != relative:
                candidates.append((candidate_width, candidate))
        if not candidates:
            return False

        metadata.parent.mkdir(parents=True, exist_ok=True)
        temporary = None
        try:
            with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=metadata.parent, delete=False) as handle:
                temporary = Path(handle.name)
                json.dump({"width": width, "height": height, "candidates": candidates}, handle)
            os.replace(temporary, metadata)
        finally:
            if temporary:
                temporary.unlink(missing_ok=True)
    except (OSError, ValueError, Image.DecompressionBombError):
        return False
    return True
