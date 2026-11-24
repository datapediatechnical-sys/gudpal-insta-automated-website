
import re
from difflib import SequenceMatcher


def normalize_text(value):
    """Normalize text for duplicate comparison."""

    value = (value or "").lower()
    value = re.sub(r"[^a-z0-9]+", " ", value)

    return " ".join(value.split())


def find_duplicate(event, existing_events, threshold=0.90):
    """Find an existing event that closely matches the new event."""

    title = normalize_text(event.get("title"))
    event_date = event.get("event_date")
    city = normalize_text(event.get("city"))

    if not title or not event_date:
        return None

    for existing in existing_events:
        if existing.get("event_date") != event_date:
            continue

        existing_city = normalize_text(existing.get("city"))

        if city and existing_city and city != existing_city:
            continue

        existing_title = normalize_text(existing.get("title"))

        similarity = SequenceMatcher(
            None,
            title,
            existing_title,
        ).ratio()

        if similarity >= threshold:
            return existing

    return None
