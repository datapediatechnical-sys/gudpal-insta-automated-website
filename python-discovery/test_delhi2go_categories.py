
import requests
from bs4 import BeautifulSoup
from urllib.parse import urljoin

BASE_URL = "https://delhi2go.in"

CATEGORY_PATHS = [
    "/events/art",
    "/events/business",
    "/events/comedy",
    "/events/dance",
    "/events/expo",
    "/events/festival",
    "/events/film",
    "/events/food",
    "/events/free",
    "/events/heritage",
    "/events/kids",
    "/events/literature",
    "/events/music",
    "/events/nightlife",
    "/events/spiritual",
    "/events/sports",
    "/events/tech",
    "/events/theatre",
    "/events/wellness",
    "/events/workshop",
]

session = requests.Session()
session.headers.update({
    "User-Agent": "Mozilla/5.0 (compatible; GudpalsDiscovery/1.0)"
})

total_unique_events = set()

print("\nTESTING DELHI2GO CATEGORY PAGES\n")

for path in CATEGORY_PATHS:
    url = urljoin(BASE_URL, path)

    try:
        response = session.get(url, timeout=20)
        response.raise_for_status()

        soup = BeautifulSoup(response.text, "html.parser")

        event_urls = {
            urljoin(BASE_URL, anchor["href"].split("#")[0])
            for anchor in soup.find_all("a", href=True)
            if anchor["href"].startswith("/event/")
        }

        total_unique_events.update(event_urls)

        heading = soup.find("h1")
        title = heading.get_text(" ", strip=True) if heading else "No H1 found"

        print(f"[OK] {path}")
        print(f"     Page: {title}")
        print(f"     Event URLs: {len(event_urls)}")

    except requests.RequestException as error:
        print(f"[FAILED] {path}: {error}")

print("\n------------------------------")
print("TOTAL UNIQUE EVENT URLS:", len(total_unique_events))
print("------------------------------")
