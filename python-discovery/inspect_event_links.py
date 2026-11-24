
from sources.delhi2go import Delhi2GoSource

source = Delhi2GoSource()

event_url = "https://delhi2go.in/event/-20261108-2cf322"

soup = source._get_soup(event_url)

print("\nEVENT PAGE LINKS\n")

for anchor in soup.find_all("a", href=True):
    text = anchor.get_text(" ", strip=True)
    href = anchor["href"]

    if text or "allevents" in href.lower():
        print(f"Text: {text!r}")
        print(f"URL:  {href}")
        print("-" * 60)
