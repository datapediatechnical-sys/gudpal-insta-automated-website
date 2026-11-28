import os
"""Multi-source Delhi NCR event discovery with fresh-batch replacement."""
from config.settings import PROJECT_SETTINGS
from discovery.category_recommender import recommend_category
from discovery.generic_scraper import discover_links, extract_event
from discovery.internet_search import search_web, allowed_http_url
from discovery.relevance_classifier import classify_senior_relevance
from sources.registry import SOURCES
from storage.json_store import save_events
from storage.neon_store import NeonStore

GENERAL_TOPICS = [
    "live music ghazal classical retro 80s 90s concerts",
    "walkathon walking group wellness yoga health camps",
    "heritage walks cultural events workshops social meetups",
    "art hobbies travel community recreation events",
]


def _queries(target_age: int):
    if target_age >= 50:
        topics = [
            "senior citizen events activities",
            "senior citizens social events meetups",
            "50 plus 55 plus 60 plus events activities",
            "retired people senior citizens events",
            "older adults community events activities",
            "senior citizen health wellness events",
            "senior citizen cultural music events",
            "senior citizen walking yoga fitness events",
            "senior citizen heritage cultural events",
            "senior citizen workshops hobbies recreation",
            "50 plus social clubs events",
            "senior citizen travel outings events",
            *GENERAL_TOPICS,
        ]
    else:
        topics = [
            f"events and activities suitable for adults aged {target_age} and above",
            *GENERAL_TOPICS,
        ]

    return [
        f"{topic} Delhi NCR upcoming event"
        for topic in topics
    ]


def _source_candidates(source):
    urls = []
    for listing_url in source.get("listing_urls", []):
        try:
            urls.extend(discover_links(listing_url, source["url"], max_links=35))
            # Include the listing itself; some sites publish events directly there.
            urls.append(listing_url)
        except Exception as error:
            print(f"Source listing skipped ({source['name']}): {error}")
    return list(dict.fromkeys(urls))


#def run_discovery(max_events=10, save_to_neon=False, target_age=50, location="Delhi NCR", source_mode="all", official_source="all", third_party_source="all",search_query="",):
def run_discovery(max_events=10, save_to_neon=False, target_age=50, location="Delhi NCR", source_mode="all", official_source="all", third_party_source="all", search_query="", session_id=None):
    """Search web first, then official organisers, then third-party platforms."""
    if location != "Delhi NCR":
        raise ValueError("This build is configured for Delhi NCR discovery only.")
    if not 1 <= int(max_events) <= 20:
        raise ValueError("Batch size must be 10 or 20.")
    if not 18 <= int(target_age) <= 100:
        raise ValueError("Target age must be between 18 and 100.")
    if source_mode not in {"all", "internet_only", "official_only", "third_party_only"}:
        raise ValueError("Invalid discovery source mode.")

    settings = PROJECT_SETTINGS
    neon = NeonStore() if save_to_neon else None
    #session_id = neon.start_discovery_session(int(target_age), location, int(max_events)) if neon else None
    if neon and session_id is None:
        session_id = neon.start_discovery_session(
            int(target_age),
            location,
            int(max_events),
        )
    discovered = []
    seen_urls = set()
    seen_fingerprints = set()
    source_errors = []
    stats = {
        "target_age": int(target_age), "location": location, "batch_size": int(max_events),
        "search_results": 0, "fetched": 0, "senior_relevant": 0,
        "likely_relevant": 0, "uncertain": 0, "other": 0,
        "duplicates": 0, "failed": 0, "saved_to_discovery": 0,
        "sources_searched": 0, "official_source_events": 0,
        "third_party_events": 0,
    }

    published_fingerprints = neon.get_published_fingerprints() if neon else set()
    temporary_fingerprints = neon.get_temporary_fingerprints() if neon else set()

    # During the current session, exclude everything already discovered.
    # Published events remain excluded permanently.
    # Temporary discoveries become reusable only after session cleanup.
    excluded_fingerprints = published_fingerprints | temporary_fingerprints

    def process_url(url, source_name, organizer_url=None, snippet="", source_type="internet_search"):
        if len(discovered) >= int(max_events) or url in seen_urls or not allowed_http_url(url):
            return
        seen_urls.add(url)
        try:
            event = extract_event(url, source_name, organizer_url, snippet)
            if not event:
                return
            classification = classify_senior_relevance(event, int(target_age))
            event.update(classification)
            event.update(recommend_category(event))
            event["source_type"] = source_type
            fingerprint = NeonStore.event_fingerprint(event) if neon else _fingerprint(event)
            if fingerprint in excluded_fingerprints or fingerprint in seen_fingerprints:
                stats["duplicates"] += 1
                return
            # Keep only events with some evidence of relevance. Unclear results remain reviewable,
            # but obvious unrelated pages are filtered by the targeted queries and event-page checks.
            seen_fingerprints.add(fingerprint)
            discovered.append(event)
            stats["fetched"] += 1
            stats[event["relevance_category"]] = stats.get(event["relevance_category"], 0) + 1
            if source_type == "official_organizer":
                stats["official_source_events"] += 1
            elif source_type == "third_party":
                stats["third_party_events"] += 1
            if neon:
                saved = neon.save_event(event, session_id=session_id)
                if saved == "saved":
                    stats["saved_to_discovery"] += 1
                elif saved == "duplicate":
                    stats["duplicates"] += 1
        except Exception as error:
            stats["failed"] += 1
            print(f"Event skipped ({url}): {error}")

    # Source mode controls the search path. In internet_only mode we never fall back
    # to organiser/platform registries. In all mode we use the configured fallback chain.
    if source_mode in {"all", "internet_only"}:
        try:
            queries = (
                [search_query.strip()]
                if search_query and search_query.strip()
                else _queries(int(target_age))
            )

            for query in queries:
                if len(discovered) >= int(max_events):
                    break

                results = search_web(query, max_results=12)
                stats["search_results"] += len(results)
                stats["sources_searched"] += 1

                for result in results:
                    if len(discovered) >= int(max_events):
                        break

                    process_url(
                        result.get("url"),
                        "Internet search",
                        snippet=result.get("snippet", ""),
                    )

        except Exception as error:
            source_errors.append(f"Internet search: {error}")
            print(source_errors[-1])

    # Approved official organiser websites.
    enabled_sources = neon.get_enabled_sources() if neon else SOURCES
    if len(discovered) < int(max_events) and source_mode in {"all", "official_only"}:
        official_sources = [s for s in enabled_sources if s["enabled"] and s["type"] == "official_organizer"]
        if official_source != "all":
            official_sources = [s for s in official_sources if s["name"] == official_source]
        for source in sorted(official_sources, key=lambda x: x["priority"]):
            if len(discovered) >= int(max_events):
                break
            stats["sources_searched"] += 1
            for url in _source_candidates(source):
                if len(discovered) >= int(max_events):
                    break
                process_url(url, source["name"], source["url"], source_type="official_organizer")

    # Third-party event platforms. In all mode this is the final fallback stage.
    if len(discovered) < int(max_events) and source_mode in {"all", "third_party_only"}:
        platform_sources = [s for s in enabled_sources if s["enabled"] and s["type"] == "third_party"]
        if third_party_source != "all":
            platform_sources = [s for s in platform_sources if s["name"] == third_party_source]
        for source in sorted(platform_sources, key=lambda x: x["priority"]):
            if len(discovered) >= int(max_events):
                break
            stats["sources_searched"] += 1
            for url in _source_candidates(source):
                if len(discovered) >= int(max_events):
                    break
                process_url(url, source["name"], source["url"], source_type="third_party")

    stats["source_errors"] = len(source_errors)
    stats["results_returned"] = len(discovered)
    #output_path = save_events(discovered, settings["storage"]["output_file"]) for local 
    output_path = None

    if not os.getenv("VERCEL"):
        output_path = save_events(
            discovered,
            settings["storage"]["output_file"],
        ) # for deployment
    if neon and session_id:
        neon.complete_discovery_session(session_id, stats, source_errors)
    print("\nDISCOVERY SUMMARY")
    for key, value in stats.items():
        print(f"{key}: {value}")
    print(f"JSON output: {output_path.resolve()}")
    return discovered, stats


def _fingerprint(event):
    import hashlib, re
    parts = [event.get("title", ""), event.get("event_date", ""), event.get("city", "")]
    normal = " ".join(re.sub(r"[^a-z0-9]+", " ", str(x).lower()).strip() for x in parts)
    return hashlib.sha256(normal.encode("utf-8")).hexdigest()
