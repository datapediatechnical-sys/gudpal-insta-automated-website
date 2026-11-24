
from discovery.category_recommender import recommend_category
from discovery.deduplication import find_duplicate


events = [
    {
        "title": "Senior Citizen Wellness Program",
        "description": "Yoga and health screening for senior citizens.",
        "event_date": "2026-11-07",
        "city": "Delhi",
    },
    {
        "title": "Guided Heritage Walk",
        "description": "Explore the historical monuments of Delhi.",
        "event_date": "2026-11-15",
        "city": "Delhi",
    },
    {
        "title": "Handmade Market Pop-up",
        "description": "A market featuring handmade products.",
        "event_date": "2026-11-22",
        "city": "Noida",
    },
]

for event in events:
    print("\nEvent:", event["title"])
    print(recommend_category(event))


existing_events = [
    {
        "title": "Senior Citizen Wellness Program",
        "event_date": "2026-11-07",
        "city": "Delhi",
    }
]

new_event = {
    "title": "Senior Citizen Wellness Programme",
    "event_date": "2026-11-07",
    "city": "Delhi",
}

print("\nDuplicate test:")
print(find_duplicate(new_event, existing_events))
