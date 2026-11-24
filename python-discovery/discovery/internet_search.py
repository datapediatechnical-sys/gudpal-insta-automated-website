"""Web search adapter with DDGS -> Tavily -> Brave fallback."""
import os
from pathlib import Path
from urllib.parse import urlparse

from dotenv import load_dotenv


load_dotenv(Path(__file__).resolve().parents[2] / ".env")

def search_web(query: str, max_results: int = 10) -> list[dict]:
    """Search using DDGS first, then Tavily, then Brave."""

    providers = (
        ("ddgs", _search_ddgs),
        ("tavily", _search_tavily),
        ("brave", _search_brave),
    )

    for provider_name, search_function in providers:
        try:
            results = search_function(query, max_results)

            if results:
                print(f"Internet search provider: {provider_name}")
                return results

            print(f"Internet search provider: {provider_name} returned no results.")

        except Exception as error:
            print(f"Internet search provider: {provider_name} failed: {error}")

    print("Internet search: No results found.")
    return []


def _search_ddgs(query: str, max_results: int) -> list[dict]:
    try:
        from ddgs import DDGS
    except ImportError as exc:
        raise RuntimeError(
            "Install the ddgs package before using DuckDuckGo search."
        ) from exc

    with DDGS() as client:
        results = list(
            client.text(
                query,
                max_results=max_results,
            )
        )

    return [
        {
            "url": item.get("href"),
            "title": item.get("title"),
            "snippet": item.get("body"),
        }
        for item in results
        if item.get("href")
    ]


def _search_tavily(query: str, max_results: int) -> list[dict]:
    import requests

    key = os.getenv("TAVILY_API_KEY")

    if not key:
        raise RuntimeError("TAVILY_API_KEY is not configured.")

    response = requests.post(
        "https://api.tavily.com/search",
        json={
            "api_key": key,
            "query": query,
            "max_results": max_results,
            "search_depth": "basic",
        },
        timeout=25,
    )

    response.raise_for_status()

    items = response.json().get("results", [])

    return [
        {
            "url": item.get("url"),
            "title": item.get("title"),
            "snippet": item.get("content"),
        }
        for item in items
        if item.get("url")
    ]


def _search_brave(query: str, max_results: int) -> list[dict]:
    import requests

    key = os.getenv("BRAVE_SEARCH_API_KEY")

    if not key:
        raise RuntimeError("BRAVE_SEARCH_API_KEY is not configured.")

    response = requests.get(
        "https://api.search.brave.com/res/v1/web/search",
        headers={
            "Accept": "application/json",
            "X-Subscription-Token": key,
        },
        params={
            "q": query,
            "count": min(max_results, 20),
        },
        timeout=20,
    )

    response.raise_for_status()

    items = response.json().get("web", {}).get("results", [])

    return [
        {
            "url": item.get("url"),
            "title": item.get("title"),
            "snippet": item.get("description"),
        }
        for item in items
        if item.get("url")
    ]


def allowed_http_url(url: str) -> bool:
    parsed = urlparse(url or "")
    return parsed.scheme in {"http", "https"} and bool(parsed.netloc)