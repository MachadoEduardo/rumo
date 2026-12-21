"""Comparison used to check that a quote really is in the text it came from."""


def normalized(text: str) -> str:
    """Ignores case and repeated spaces, line breaks included."""
    return " ".join(text.split()).casefold()


def contains_quote(text: str, quote: str) -> bool:
    wanted = normalized(quote)
    return bool(wanted) and wanted in normalized(text)
