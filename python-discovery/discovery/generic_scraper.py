"""Conservative public-page event extractor for search results and approved source pages."""
import json
import re
from datetime import date, datetime
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup

HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; GudpalsEventDiscovery/1.0; +https://gudpals.in)"}
NCR_CITIES = ["New Delhi", "Delhi", "Gurugram", "Gurgaon", "Noida", "Ghaziabad", "Faridabad"]


def fetch_page(url: str):
    response = requests.get(url, headers=HEADERS, timeout=18)
    response.raise_for_status()
    if "text/html" not in response.headers.get("content-type", ""):
        return None
    return BeautifulSoup(response.text, "html.parser")


def _jsonld_events(soup):
    found = []
    for script in soup.find_all("script", type="application/ld+json"):
        try:
            data = json.loads(script.string or script.get_text())
        except (ValueError, TypeError):
            continue
        nodes = data if isinstance(data, list) else [data]
        for node in nodes:
            if isinstance(node, dict) and "@graph" in node:
                nodes.extend(x for x in node["@graph"] if isinstance(x, dict))
            if isinstance(node, dict):
                kind = node.get("@type", [])
                if "Event" in (kind if isinstance(kind, list) else [kind]):
                    found.append(node)
    return found


def _iso_date(value):
    if not value:
        return None
    try:
        return datetime.fromisoformat(str(value).replace("Z", "+00:00")).date().isoformat()
    except ValueError:
        match = re.search(r"20\d{2}-\d{2}-\d{2}", str(value))
        return match.group(0) if match else None


def _city(text):
    lowered = (text or "").lower()
    for city in NCR_CITIES:
        if re.search(r"(?<![a-z])" + re.escape(city.lower()) + r"(?![a-z])", lowered):
            return "Gurugram" if city == "Gurgaon" else city
    return None


def extract_event(url: str, source_name: str, organizer_url: str | None = None, search_snippet: str = ""):
    soup = fetch_page(url)
    if soup is None:
        return None
    title_tag = soup.find("h1") or soup.find("title")
    title = title_tag.get_text(" ", strip=True) if title_tag else ""
    if not title:
        return None
    meta = soup.find("meta", attrs={"name": "description"}) or soup.find("meta", attrs={"property": "og:description"})
    description = (meta.get("content") or "").strip() if meta else ""
    text = re.sub(r"\s+", " ", soup.get_text(" ", strip=True))[:18000]
    json_events = _jsonld_events(soup)
    data = json_events[0] if json_events else {}
    start = data.get("startDate")
    location = data.get("location") or {}
    address = location.get("address") if isinstance(location, dict) else {}
    if isinstance(address, dict):
        address_text = ", ".join(str(address.get(k)) for k in ("streetAddress", "addressLocality", "addressRegion") if address.get(k))
    else:
        address_text = str(address or "")
    city = _city(" ".join([address_text, text[:6000]]))
    if not city:
        return None
    event_date = _iso_date(start) or _extract_date(text)
    if not event_date or event_date < date.today().isoformat():
        return None
    organizer_data = data.get("organizer") or {}
    organizer_page = organizer_data.get("url") if isinstance(organizer_data, dict) else None
    organizer = organizer_data.get("name") if isinstance(organizer_data, dict) else organizer_data
    age_min = _extract_age(text)
    image = data.get("image")
    if isinstance(image, list):
        image = image[0] if image else None
    if isinstance(image, dict):
        image = image.get("url")
    if not image:
        image_tag = soup.find("meta", attrs={"property": "og:image"})
        image = image_tag.get("content") if image_tag else None
    ticket = None
    for anchor in soup.find_all("a", href=True):
        label = anchor.get_text(" ", strip=True).lower()
        if any(word in label for word in ("register", "book now", "get tickets", "tickets")):
            ticket = urljoin(url, anchor["href"])
            break
    price = _extract_price(text)
    price_type = "free" if re.search(r"\bfree\b", text, re.I) else ("paid" if price else "unknown")
    return {
        "title": title[:500], "description": (description or text[:4000]),
        "search_text": text, "event_date": event_date,
        "start_time": _extract_time(str(start or "") + " " + text[:3000]),
        "city": city, "region": "Delhi NCR", "venue": address_text or None,
        "address": address_text or None, "age_minimum": age_min,
        "age_maximum": _extract_age_maximum(text), "organizer": organizer or source_name,
        "source_name": source_name, "source_url": url,
        "organizer_source_url": organizer_url or organizer_page or url,
        "ticket_url": ticket, "image_url": image,
        "price": price or ("Free" if price_type == "free" else None), "price_type": price_type,
        "discovered_categories": [], "original_platform": None,
        "search_snippet": search_snippet,
    }


def discover_links(listing_url: str, base_url: str, max_links: int = 40) -> list[str]:
    soup = fetch_page(listing_url)
    if soup is None:
        return []
    host = urlparse(base_url).netloc.lower().removeprefix("www.")
    links = []
    for anchor in soup.find_all("a", href=True):
        href = urljoin(listing_url, anchor["href"].split("#")[0])
        parsed = urlparse(href)
        link_host = parsed.netloc.lower().removeprefix("www.")
        if parsed.scheme not in ("http", "https") or link_host != host:
            continue
        if href.rstrip("/") == base_url.rstrip("/") or any(x in href.lower() for x in ("login", "signup", "privacy", "contact", "about", "facebook.com")):
            continue
        if href not in links:
            links.append(href)
        if len(links) >= max_links:
            break
    return links


def _extract_date(text):
    patterns = [
        (r"20\d{2}-\d{2}-\d{2}", ("%Y-%m-%d",)),
        (r"\b\d{1,2}[/-]\d{1,2}[/-]20\d{2}\b", ("%d/%m/%Y", "%d-%m-%Y", "%m/%d/%Y")),
        (r"\b\d{1,2}\s+[A-Za-z]{3,9},?\s+20\d{2}\b", ("%d %B %Y", "%d %b %Y", "%d %B, %Y", "%d %b, %Y")),
        (r"\b[A-Za-z]{3,9}\s+\d{1,2},?\s+20\d{2}\b", ("%B %d %Y", "%b %d %Y", "%B %d, %Y", "%b %d, %Y")),
    ]
    for pattern, formats in patterns:
        match = re.search(pattern, text or "", re.I)
        if match:
            raw = re.sub(r"\s+", " ", match.group(0))
            for fmt in formats:
                try:
                    return datetime.strptime(raw, fmt).date().isoformat()
                except ValueError:
                    pass
    return None


def _extract_age(text):
    match = re.search(r"(?:age(?:d)?\s*)?(\d{2})\s*(?:\+|years?\s+and\s+above)", text or "", re.I)
    return int(match.group(1)) if match else None


def _extract_age_maximum(text):
    match = re.search(r"\b(?:ages?\s*)?(\d{1,2})\s*(?:-|to)\s*(\d{1,2})\s*(?:years?)?\b", text or "", re.I)
    return int(match.group(2)) if match else None


def _extract_time(text):
    match = re.search(r"\b(\d{1,2}:\d{2})\s*(AM|PM)\b", text or "", re.I)
    if not match:
        return None
    try:
        return datetime.strptime(match.group(1) + " " + match.group(2), "%I:%M %p").strftime("%H:%M")
    except ValueError:
        return None


def _extract_price(text):
    match = re.search(r"(?:₹|INR\s*)([\d,]+)", text or "", re.I)
    return "₹" + match.group(1) if match else None
