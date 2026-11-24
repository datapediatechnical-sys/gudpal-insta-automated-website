
import requests
from bs4 import BeautifulSoup
from urllib.parse import urljoin

URL = (
    "https://delhi2go.in/event/"
    "senior-citizen-wellness-program-20261107-801d83"
)

headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                  "AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36"
}

response = requests.get(URL, headers=headers, timeout=20)
response.raise_for_status()

soup = BeautifulSoup(response.text, "html.parser")

print("PAGE TITLE:")
print(soup.title.get_text(" ", strip=True) if soup.title else "Not found")

print("\nMETA DESCRIPTION:")
meta = soup.find("meta", attrs={"name": "description"})
print(meta.get("content", "Not found") if meta else "Not found")

print("\nHEADINGS:")
for heading in soup.find_all(["h1", "h2", "h3"]):
    text = heading.get_text(" ", strip=True)
    if text:
        print("-", text)

print("\nRELEVANT LINKS:")
keywords = ("register", "ticket", "book", "event", "indiarunning")

for link in soup.find_all("a", href=True):
    label = link.get_text(" ", strip=True)
    href = urljoin(URL, link["href"])

    if any(word in f"{label} {href}".lower() for word in keywords):
        print(f"- {label or '(no link text)'}: {href}")

print("\nPAGE TEXT:")
text = soup.get_text(" ", strip=True)
print(text[:4000])



from urllib.parse import urljoin
import requests
from bs4 import BeautifulSoup

base_url = (
    "https://delhi2go.in/event/"
    "senior-citizen-wellness-program-20261107-801d83"
)
details_url = urljoin(
    base_url,
    "/go/senior-citizen-wellness-program-20261107-801d83",
)

try:
    response = requests.get(
        details_url,
        headers=headers,
        timeout=20,
        allow_redirects=True,
    )

    print("\nORIGINAL EVENT LINK CHECK")
    print("HTTP status:", response.status_code)
    print("Final URL:", response.url)

    soup = BeautifulSoup(response.text, "html.parser")
    print(
        "Page title:",
        soup.title.get_text(" ", strip=True) if soup.title else "Not found",
    )

except requests.RequestException as error:
    print("Could not retrieve organiser link:", error)



from urllib.parse import urlparse

registration_url = (
    "https://www.indiarunning.com/events/"
    "seniorcitizenwellnessprogramdelhi7thnovember2026-21434"
)

try:
    response = requests.get(
        registration_url,
        headers=headers,
        timeout=20,
        allow_redirects=True,
    )
    response.raise_for_status()

    soup = BeautifulSoup(response.text, "html.parser")

    print("\n" + "=" * 55)
    print("INDIARUNNING REGISTRATION PAGE")
    print("HTTP status:", response.status_code)
    print("Final URL:", response.url)
    print(
        "Page title:",
        soup.title.get_text(" ", strip=True) if soup.title else "Not found",
    )

    print("\nPAGE HEADINGS:")
    for heading in soup.find_all(["h1", "h2", "h3"]):
        value = heading.get_text(" ", strip=True)
        if value:
            print("-", value)

    print("\nREGISTRATION LINKS:")
    for link in soup.find_all("a", href=True):
        label = link.get_text(" ", strip=True)
        href = urljoin(response.url, link["href"])

        if any(word in f"{label} {href}".lower()
               for word in ("register", "ticket", "book", "sign up")):
            print(f"- {label or '(no link text)'}: {href}")

    print("\nPAGE TEXT:")
    print(soup.get_text(" ", strip=True)[:5000])

except requests.RequestException as error:
    print("Registration page request failed:", error)
