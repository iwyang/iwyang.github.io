"""Fetch KOReader progress for Hugo without publishing sync metadata."""
import json
import os
from pathlib import Path
import re
import sys
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener


class NoRedirect(HTTPRedirectHandler):
    """Keep the KOReader credentials on the configured origin."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def normalize_title(title):
    title = re.sub(r"\.(epub|kepub|pdf|mobi|azw3|fb2|txt|djvu)$", "", title.strip(), flags=re.I)
    return title.strip().removeprefix("《").removesuffix("》").strip()


def summarize(documents):
    by_title = {}
    by_document = {}
    for document in documents:
        percentage = document.get("percentage")
        timestamp = document.get("timestamp")
        if type(percentage) not in (int, float) or not 0 <= percentage <= 1:
            continue
        if type(timestamp) not in (int, float):
            continue
        title = document.get("title") or document.get("filename")
        title = normalize_title(title) if isinstance(title, str) else ""
        document_id = document.get("document")
        value = int(percentage * 100 + 0.5)
        if isinstance(document_id, str) and document_id:
            if document_id not in by_document or timestamp > by_document[document_id][0]:
                by_document[document_id] = (timestamp, value)
        if title and (title not in by_title or timestamp > by_title[title][0]):
            by_title[title] = (timestamp, value)
    return {
        "by_title": {title: entry[1] for title, entry in by_title.items()},
        "by_document": {document_id: entry[1] for document_id, entry in by_document.items()},
    }


def main():
    url = os.environ.get("KOREADER_PROGRESS_URL", "").strip().rstrip("/")
    if not url:
        return
    user = os.environ.get("KOREADER_PROGRESS_USER")
    key = os.environ.get("KOREADER_PROGRESS_KEY")
    parts = urlsplit(url)
    if (parts.scheme != "https" or not parts.hostname or parts.username
            or parts.password or parts.query or parts.fragment or not user or not key):
        sys.exit("KOReader progress requires an HTTPS server URL and both configured credentials.")
    request = Request(url + "/syncs/documents", headers={
        "Accept": "application/json", "X-Auth-User": user, "X-Auth-Key": key,
    })
    try:
        with build_opener(NoRedirect()).open(request, timeout=15) as response:
            documents = json.load(response)["documents"]
        if not isinstance(documents, list) or not all(isinstance(item, dict) for item in documents):
            raise ValueError
    except HTTPError as error:
        sys.exit(f"KOReader progress request failed (HTTP {error.code}).")
    except (URLError, TimeoutError, ValueError, KeyError, TypeError):
        sys.exit("KOReader progress response unavailable or invalid.")
    output = Path("data/reading_progress.json")
    output.parent.mkdir(exist_ok=True)
    output.write_text(json.dumps(summarize(documents), ensure_ascii=False), encoding="utf-8")


if __name__ == "__main__":
    main()
