
import json
import re
from datetime import date, datetime
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup

BASE_URL = "https://delhi2go.in"
CATEGORY_URL = f"{BASE_URL}/events/wellness"

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36"
    )
}

MAX_EVENTS = 20
TODAY = date.today()


def get_soup(url):
    response = requests.get(
        url,
        headers=HEADERS,
        timeout=20,
    )
    response.raise_for_status()
    return BeautifulSoup(response.text, "html.parser")


def discover_event_links():
    soup = get_soup(CATEGORY_URL)
    links = set()

    for anchor in soup.find_all("a", href=True):
        full_url = urljoin(BASE_URL, anchor["href"])
        path = urlparse(full_url).path

        if re.fullmatch(r"/event/[^/]+", path):
            links.add(full_url.split("?")[0])

    print("Unique event links found on listing page:", len(links))

    return sorted(links)


def extract_date(url, page_text):
    # Prefer YYYYMMDD embedded in the event URL.
    match = re.search(r"(20\d{2})(\d{2})(\d{2})", url)

    if match:
        try:
            return datetime.strptime(
                match.group(0), "%Y%m%d"
            ).date()
        except ValueError:
            pass

    # Fallback: dates written as "7 November 2026".
    match = re.search(
        r"\b(\d{1,2}\s+[A-Za-z]+\s+20\d{2})\b",
        page_text,
    )

    if match:
        try:
            return datetime.strptime(
                match.group(1), "%d %B %Y"
            ).date()
        except ValueError:
            pass

    return None


def extract_age(page_text):
    patterns = [
        r"\b(?:ages?|aged)\s+(\d{2})\s*(?:\+|and above)\b",
        r"\b(\d{2})\s*(?:years?\s+and\s+above|years?\s*\+)\b",
        r"\b(?:senior citizens?|older adults?)\s*(?:aged\s*)?(\d{2})\s*\+",
    ]

    for pattern in patterns:
        match = re.search(pattern, page_text, re.IGNORECASE)
        if match:
            return int(match.group(1))

    return None


def extract_event(url):
    soup = get_soup(url)

    heading = soup.find("h1")
    title = heading.get_text(" ", strip=True) if heading else None

    page_text = soup.get_text(" ", strip=True)

    description_tag = soup.find(
        "meta", attrs={"name": "description"}
    )
    description = (
        description_tag.get("content", "").strip()
        if description_tag else ""
    )

    event_date = extract_date(url, page_text)
    age_minimum = extract_age(page_text)

    issues = []

    if not title:
        issues.append("Title missing")

    if not event_date:
        issues.append("Date missing")
    elif event_date <= TODAY:
        issues.append("Event date is not in the future")

    if age_minimum is None:
        issues.append("Age eligibility not confirmed")
    elif age_minimum < 50:
        issues.append("Minimum age is below 50")

    # Do not assume the venue or price when not reliably extracted.
    event = {
        "title": title,
        "event_date": event_date.isoformat() if event_date else None,
        "age_minimum": age_minimum,
        "description": description,
        "source_url": url,
        "price": (
            "Free"
            if re.search(r"\bPrice\s+Free\b", page_text, re.I)
            else None
        ),
        "city": "Delhi NCR",
        "venue": None,
        "review_status": "Needs manual review",
        "checks": {
            "eligible_for_review": not issues,
            "issues": issues,
        },
    }

    return event


def main():
    print("Discovering Delhi2go Wellness events...")

    links = discover_event_links()
    print(f"Found {len(links)} event links.")

    events = []

    for index, url in enumerate(links, start=1):
        print(f"\n[{index}/{len(links)}] Checking: {url}")

        try:
            event = extract_event(url)
            events.append(event)

            print("Title:", event["title"])
            print("Date:", event["event_date"])
            print("Age:", event["age_minimum"])
            print("Eligible for review:", event["checks"]["eligible_for_review"])

        except requests.RequestException as error:
            print("Could not retrieve event:", error)

    print("\n" + "=" * 55)
    print("DISCOVERY SUMMARY")
    print("Total extracted:", len(events))
    print(
        "Passed basic checks:",
        sum(e["checks"]["eligible_for_review"] for e in events),
    )

    with open("discovered_events.json", "w", encoding="utf-8") as file:
        json.dump(events, file, indent=2, ensure_ascii=False)

    print("Saved results to discovered_events.json")


if __name__ == "__main__":
    main()
