
import re
from datetime import datetime
from urllib.parse import urljoin, urlparse, parse_qs

import requests
from bs4 import BeautifulSoup

from sources.base import EventSource


class Delhi2GoSource(EventSource):
    """Event discovery connector for Delhi2go."""

    CATEGORY_PATHS = {
        "art": "/events/art",
        "business": "/events/business",
        "comedy": "/events/comedy",
        "dance": "/events/dance",
        "expo": "/events/expo",
        "festival": "/events/festival",
        "film": "/events/film",
        "food": "/events/food",
        "free": "/events/free",
        "heritage": "/events/heritage",
        "kids": "/events/kids",
        "literature": "/events/literature",
        "music": "/events/music",
        "nightlife": "/events/nightlife",
        "spiritual": "/events/spiritual",
        "sports": "/events/sports",
        "tech": "/events/tech",
        "theatre": "/events/theatre",
        "wellness": "/events/wellness",
        "workshop": "/events/workshop",
    }

    NCR_CITIES = {
        "delhi": "Delhi",
        "new delhi": "New Delhi",
        "gurgaon": "Gurugram",
        "gurugram": "Gurugram",
        "noida": "Noida",
        "ghaziabad": "Ghaziabad",
        "faridabad": "Faridabad",
    }

    def __init__(self, base_url="https://delhi2go.in"):
        super().__init__("Delhi2go", base_url)

        self.session = requests.Session()
        self.session.headers.update({
            "User-Agent": (
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36"
            )
        })

        self.event_categories = {}
        self.source_errors = []

    def _get_soup(self, url):
        response = self.session.get(url, timeout=20)
        response.raise_for_status()
        return BeautifulSoup(response.text, "html.parser")

    @staticmethod
    def _extract_date(event_url):
        match = re.search(r"(20\d{2})(\d{2})(\d{2})", event_url)

        if not match:
            return None

        try:
            return datetime.strptime(
                match.group(0), "%Y%m%d"
            ).date().isoformat()
        except ValueError:
            return None

    @staticmethod
    def _extract_age(page_text):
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

    @staticmethod
    def _extract_time(page_text):
        match = re.search(
            r"\b(?:at\s+)?(\d{1,2}):(\d{2})\s*(AM|PM)\b",
            page_text,
            re.IGNORECASE,
        )

        if not match:
            return None

        try:
            parsed = datetime.strptime(
                f"{match.group(1)}:{match.group(2)} {match.group(3)}",
                "%I:%M %p",
            )
            return parsed.strftime("%H:%M")
        except ValueError:
            return None

    @classmethod
    def _extract_city(cls, page_text):
        text = page_text.lower()

        for city_key, city_name in cls.NCR_CITIES.items():
            if re.search(
                rf"(?<!\w){re.escape(city_key)}(?!\w)",
                text,
            ):
                return city_name

        return None

    @staticmethod
    def _extract_price(page_text):
        match = re.search(
            r"\bPrice\s+(.+?)(?=\s+Type\s+|\s+Listed on\s+|\s+About this event\b)",
            page_text,
            re.IGNORECASE,
        )

        if not match:
            return {
                "price": None,
                "price_type": "unknown",
            }

        price_text = match.group(1).strip()

        if price_text.lower() == "free":
            return {
                "price": "Free",
                "price_type": "free",
            }

        amount_match = re.search(
            r"(?:₹|Rs\.?\s*)([\d,]+)",
            price_text,
            re.IGNORECASE,
        )

        if amount_match:
            return {
                "price": f"₹{amount_match.group(1)}",
                "price_type": "paid",
            }

        return {
            "price": None,
            "price_type": "unknown",
        }

    @staticmethod
    def _extract_organizer(soup):
        text = soup.get_text(" ", strip=True)

        match = re.search(
            r"It's organised by\s+(.+?)(?:\.|#|Where it is)",
            text,
            re.IGNORECASE,
        )

        if match:
            return match.group(1).strip()

        return None

    @staticmethod
    def _extract_venue(page_text):
        match = re.search(
            r"Where it is\s+(.+?)\s+Open in Maps",
            page_text,
            re.IGNORECASE,
        )

        return match.group(1).strip(" ,") if match else None

    @classmethod
    def _extract_city_from_map(cls, soup):
        for anchor in soup.find_all("a", href=True):
            href = anchor["href"]

            if "google.com/maps" not in href:
                continue

            query_params = parse_qs(urlparse(href).query)
            location = query_params.get("query", [""])[0]

            if not location:
                continue

            city = cls._extract_city(location)

            if city:
                return city

        return None    

    @staticmethod
    def _extract_ticket_url(soup, event_url):
        for anchor in soup.find_all("a", href=True):
            if anchor.get_text(" ", strip=True).lower() == "get tickets":
                return urljoin(event_url, anchor["href"])

        return None

    @staticmethod
    def _extract_original_platform(page_text):
        match = re.search(
            r"\bListed on\s+([A-Za-z0-9 &.-]+?)(?=\s+Get tickets|\s+About this event)",
            page_text,
            re.IGNORECASE,
        )

        return match.group(1).strip() if match else None

    def discover_event_urls(self):
        """Discover unique event URLs across all configured categories."""

        self.event_categories.clear()
        self.source_errors.clear()

        for category, path in self.CATEGORY_PATHS.items():
            category_url = urljoin(self.base_url, path)

            try:
                soup = self._get_soup(category_url)

                for anchor in soup.find_all("a", href=True):
                    event_url = urljoin(
                        self.base_url,
                        anchor["href"],
                    )

                    parsed = urlparse(event_url)

                    if (
                        parsed.netloc == urlparse(self.base_url).netloc
                        and re.fullmatch(r"/event/[^/]+", parsed.path)
                    ):
                        event_url = event_url.split("?")[0]

                        self.event_categories.setdefault(
                            event_url, set()
                        ).add(category)

                print(f"[OK] Category checked: {category}")

            except requests.RequestException as error:
                message = f"{category}: {error}"
                self.source_errors.append(message)
                print(f"[SKIPPED] {message}")

        print(
            f"\nUnique event URLs discovered: "
            f"{len(self.event_categories)}"
        )

        return sorted(self.event_categories.keys())

    def fetch_event(self, event_url):
        """Retrieve raw and structured information from an event page."""

        try:
            soup = self._get_soup(event_url)
        except requests.RequestException as error:
            self.source_errors.append(
                f"Event fetch failed: {event_url}: {error}"
            )
            return None

        heading = soup.find("h1")
        title = heading.get_text(" ", strip=True) if heading else None

        description_tag = soup.find(
            "meta",
            attrs={"name": "description"},
        )

        meta_description = (
            description_tag.get("content", "").strip()
            if description_tag else ""
        )

        page_text = soup.get_text(" ", strip=True)

        description = meta_description or page_text

        price_data = self._extract_price(page_text)
        venue = self._extract_venue(page_text)

        return {
            "title": title,
            "description": description,
            "search_text": page_text,
            "event_date": self._extract_date(event_url),
            "start_time": self._extract_time(page_text),
            "end_time": None,
            "venue": venue,
            "address": venue,
            "city": self._extract_city_from_map(soup),
            "region": "Delhi NCR",
            "price": price_data["price"],
            "price_type": price_data["price_type"],
            "age_minimum": self._extract_age(page_text),
            "age_maximum": None,
            "organizer": self._extract_organizer(soup),
            "source_name": self.source_name,
            "source_url": event_url,
            "ticket_url": self._extract_ticket_url(soup, event_url),
            "organizer_source_url": None,
            "original_platform": self._extract_original_platform(page_text),
            "discovered_categories": sorted(
                self.event_categories.get(event_url, set())
            ),
            "raw_page_text": page_text,
        }
