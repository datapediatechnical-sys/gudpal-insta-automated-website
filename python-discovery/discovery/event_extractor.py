
import re


def normalize_event(raw_event):
    """Normalize raw source data into a consistent event structure."""

    title = raw_event.get("title")
    description = raw_event.get("description") or ""
    venue = raw_event.get("venue")
    address = raw_event.get("address")

    event_text = " ".join(
        str(value)
        for value in [title, description, venue, address]
        if value
    )

    event_text = re.sub(r"\s+", " ", event_text).strip()

    return {
        "title": title.strip() if isinstance(title, str) else title,
        "description": description.strip(),
        "image_url": raw_event.get("image_url"),
        "event_date": raw_event.get("event_date"),
        "start_time": raw_event.get("start_time"),
        "end_time": raw_event.get("end_time"),
        "venue": venue,
        "address": address,
        "city": raw_event.get("city"),
        "region": raw_event.get("region"),
        "price": raw_event.get("price"),
        "price_type": raw_event.get("price_type", "unknown"),
        "age_minimum": raw_event.get("age_minimum"),
        "age_maximum": raw_event.get("age_maximum"),
        "organizer": raw_event.get("organizer"),
        "source_name": raw_event.get("source_name"),
        "source_url": raw_event.get("source_url"),
        "ticket_url": raw_event.get("ticket_url"),
        "organizer_source_url": raw_event.get("organizer_source_url"),
        "original_platform": raw_event.get("original_platform"),
        "discovered_categories": raw_event.get(
            "discovered_categories", []
        ),
        "search_text": raw_event.get("search_text") or event_text,
        "source_type": raw_event.get("source_type"),
    }
