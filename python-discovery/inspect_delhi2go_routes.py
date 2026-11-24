
import requests
from bs4 import BeautifulSoup
from urllib.parse import urljoin, urlparse

BASE_URL = "https://delhi2go.in"

session = requests.Session()
session.headers.update({
    "User-Agent": "Mozilla/5.0 (compatible; GudpalsDiscovery/1.0)"
})

keywords = [
    "event", "meetup", "social", "music", "show",
    "tour", "travel", "activity", "workshop",
    "wellness", "health", "market", "store",
    "shopping", "heritage", "flea"
]

def get_page(url):
    response = session.get(url, timeout=20)
    response.raise_for_status()
    return response.text

print("\n--- HOMEPAGE LINKS ---")

try:
    html = get_page(BASE_URL)
    soup = BeautifulSoup(html, "html.parser")

    links = set()

    for anchor in soup.find_all("a", href=True):
        full_url = urljoin(BASE_URL, anchor["href"])
        parsed = urlparse(full_url)

        if parsed.netloc == urlparse(BASE_URL).netloc:
            links.add(full_url.split("#")[0])

    for url in sorted(links):
        if any(word in url.lower() for word in keywords):
            print(url)

except requests.RequestException as error:
    print("Homepage error:", error)


print("\n--- ROBOTS.TXT ---")

try:
    robots = get_page(urljoin(BASE_URL, "/robots.txt"))
    print(robots[:5000])
except requests.RequestException as error:
    print("Robots error:", error)


print("\n--- SITEMAP URLS ---")

sitemap_urls = [
    urljoin(BASE_URL, "/sitemap.xml"),
    urljoin(BASE_URL, "/sitemap_index.xml"),
]

found_sitemaps = set()

for sitemap_url in sitemap_urls:
    try:
        xml = get_page(sitemap_url)
        soup = BeautifulSoup(xml, "xml")

        for loc in soup.find_all("loc"):
            found_sitemaps.add(loc.get_text(strip=True))

    except requests.RequestException:
        continue

for url in sorted(found_sitemaps):
    print(url)

    if url.lower().endswith(".xml"):
        try:
            xml = get_page(url)
            soup = BeautifulSoup(xml, "xml")

            for loc in soup.find_all("loc"):
                page_url = loc.get_text(strip=True)

                if any(word in page_url.lower() for word in keywords):
                    print("  ", page_url)

        except requests.RequestException:
            pass
