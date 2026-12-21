"""Comparisons used to check that a quote or a name really is in a text."""

import re


def normalized(text: str) -> str:
    """Ignores case and repeated spaces, line breaks included."""
    return " ".join(text.split()).casefold()


def contains_quote(text: str, quote: str) -> bool:
    wanted = normalized(quote)
    return bool(wanted) and wanted in normalized(text)


def mentions(text: str, name: str) -> bool:
    """Whole names only: "Java" is not in "JavaScript", nor "C" in "C++"."""
    pattern = rf"(?<!\w){re.escape(name.strip())}(?![\w+#])"
    return re.search(pattern, text, re.IGNORECASE) is not None
