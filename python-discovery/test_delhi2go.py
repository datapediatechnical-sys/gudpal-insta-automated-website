
from pprint import pprint

from sources.delhi2go import Delhi2GoSource


def main():
    source = Delhi2GoSource()

    print("Starting Delhi2go discovery...\n")

    event_urls = source.discover_event_urls()

    print("\nSOURCE SUMMARY")
    print("Total unique events:", len(event_urls))
    print("Source errors:", source.source_errors)

    if not event_urls:
        print("\nNo event URLs discovered.")
        return

    print("\nTESTING FIRST EVENT")

    event = source.fetch_event(event_urls[0])

    if not event:
        print("Failed to fetch the first event.")
        return

    print("\nCOMPLETE RAW EVENT DATA")
    pprint(event, sort_dicts=False)


if __name__ == "__main__":
    main()
