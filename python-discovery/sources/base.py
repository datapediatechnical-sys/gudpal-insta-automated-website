
from abc import ABC, abstractmethod


class EventSource(ABC):
    """Base interface for all event discovery sources."""

    def __init__(self, source_name: str, base_url: str):
        self.source_name = source_name
        self.base_url = base_url

    @abstractmethod
    def discover_event_urls(self) -> list[str]:
        """Return event page URLs discovered from this source."""
        pass

    @abstractmethod
    def fetch_event(self, event_url: str) -> dict:
        """Fetch and return raw event information."""
        pass
