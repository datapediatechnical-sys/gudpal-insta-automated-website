
from sources.base import EventSource


class TestSource(EventSource):
    def discover_event_urls(self):
        return []

    def fetch_event(self, event_url):
        return {}


source = TestSource(
    source_name="Test Source",
    base_url="https://example.com",
)

print("Source name:", source.source_name)
print("Base URL:", source.base_url)
print("Discovered URLs:", source.discover_event_urls())
print("Connector interface working.")
