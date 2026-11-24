import unittest
from unittest.mock import patch
from bs4 import BeautifulSoup

from discovery.generic_scraper import extract_event, _extract_date
from discovery.relevance_classifier import classify_senior_relevance


class RelevanceTests(unittest.TestCase):
    def test_senior_specific_event(self):
        result = classify_senior_relevance({"title": "Senior Citizens Yoga", "description": "For older adults"}, 50)
        self.assertEqual(result["relevance_category"], "senior_relevant")

    def test_general_music_event_is_likely_relevant(self):
        result = classify_senior_relevance({"title": "90s Bollywood Music Night", "description": "Live concert in Delhi"}, 50)
        self.assertEqual(result["relevance_category"], "likely_relevant")

    def test_event_maximum_below_target_is_other(self):
        result = classify_senior_relevance({"title": "Youth Camp", "age_maximum": 35}, 50)
        self.assertEqual(result["relevance_category"], "other")

    def test_other_target_age_is_supported(self):
        result = classify_senior_relevance({"title": "Classical Music Concert"}, 30)
        self.assertEqual(result["relevance_category"], "likely_relevant")


class ExtractionTests(unittest.TestCase):
    def test_named_month_date(self):
        self.assertEqual(_extract_date("Concert on 21 November 2026"), "2026-11-21")

    def test_jsonld_event_extraction(self):
        html = '''<html><head><title>Ghazal Night</title>
        <meta name="description" content="Ghazal concert in New Delhi">
        <meta property="og:image" content="https://example.org/poster.jpg">
        <script type="application/ld+json">{"@context":"https://schema.org","@type":"Event","name":"Ghazal Night","startDate":"2027-01-10T18:00:00+05:30","location":{"@type":"Place","name":"Auditorium","address":{"@type":"PostalAddress","addressLocality":"New Delhi"}},"organizer":{"@type":"Organization","name":"Test Organizer","url":"https://example.org"}}</script>
        </head><body><h1>Ghazal Night</h1><p>New Delhi 10 January 2027</p><a href="/register">Register</a></body></html>'''
        with patch("discovery.generic_scraper.fetch_page", return_value=BeautifulSoup(html, "html.parser")):
            event = extract_event("https://example.org/event/ghazal", "Test Organizer")
        self.assertEqual(event["event_date"], "2027-01-10")
        self.assertEqual(event["city"], "New Delhi")
        self.assertEqual(event["organizer_source_url"], "https://example.org")
        self.assertEqual(event["image_url"], "https://example.org/poster.jpg")


if __name__ == "__main__":
    unittest.main()
