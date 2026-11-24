
import json
from pathlib import Path


def save_events(events, output_file):
    """Save processed discovery records to a local JSON file."""

    output_path = Path(output_file)
    output_path.parent.mkdir(parents=True, exist_ok=True)

    with output_path.open("w", encoding="utf-8") as file:
        json.dump(
            events,
            file,
            ensure_ascii=False,
            indent=2,
        )

    return output_path
