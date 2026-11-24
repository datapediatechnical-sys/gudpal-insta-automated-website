
from config.categories import GUDPALS_CATEGORIES


CATEGORY_KEYWORDS = {
    "meetups": [
        "meetup", "networking", "social gathering", "community",
        "club", "discussion", "get together", "get-together",
        "交流", "social event",
    ],
    "events": [
        "concert", "music", "festival", "exhibition", "show",
        "performance", "theatre", "theater", "comedy",
        "cultural event", "celebration", "fair",
    ],
    "travel": [
        "heritage walk", "walking tour", "city tour", "sightseeing",
        "day trip", "excursion", "travel", "holiday", "tour",
        "pilgrimage", "guided tour",
    ],
    "activities": [
        "workshop", "pottery", "painting", "craft", "cooking class",
        "dance class", "sports", "games", "hobby", "hands-on",
        "recreational activity",
    ],
    "health": [
        "health camp", "wellness", "yoga", "meditation",
        "fitness", "health checkup", "health check-up",
        "medical camp", "therapy", "mental health",
        "health screening",
    ],
    "stores": [
        "market", "pop-up", "popup", "shopping", "bazaar",
        "handmade products", "craft market", "exhibition sale",
        "flea market",
    ],
}


def recommend_category(event):
    """Recommend a Gudpals category based on event content."""

    title = event.get("title") or ""
    description = event.get("description") or ""
    text = f"{title} {description} {event.get('search_text') or ''}".lower()

    scores = {}

    for category, keywords in CATEGORY_KEYWORDS.items():
        scores[category] = sum(
            1 for keyword in keywords if keyword in text
        )

    best_category = max(scores, key=scores.get)
    best_score = scores[best_category]

    if best_score == 0:
        return {
            "recommended_category": None,
            "category_reason": "Insufficient information to recommend a category.",
        }

    return {
        "recommended_category": best_category,
        "category_reason": (
            f"Recommended {GUDPALS_CATEGORIES[best_category]} "
            f"based on matching event keywords."
        ),
    }
