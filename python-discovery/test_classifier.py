
from discovery.event_extractor import normalize_event
from discovery.relevance_classifier import classify_senior_relevance


test_events = [
    {
        "title": "Senior Citizen Wellness Program",
        "description": "A wellness programme for ages 60+.",
        "age_minimum": 60,
    },
    {
        "title": "Senior Health Camp",
        "description": "A special health camp for elderly people.",
    },
    {
        "title": "Weekend Yoga Session",
        "description": "A general yoga session for everyone.",
    },
    {
        "title": "Young Professionals Meetup",
        "description": "Networking event for people aged 18 to 35.",
        "age_minimum": 18,
        "age_maximum": 35,
    },
]


for raw_event in test_events:
    event = normalize_event(raw_event)
    result = classify_senior_relevance(event)

    print("\nEvent:", event["title"])
    print("Classification:", result["relevance_category"])
    print("Reason:", result["relevance_reason"])
