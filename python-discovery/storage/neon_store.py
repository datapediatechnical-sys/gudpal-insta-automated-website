import json
import hashlib
import os
import re

import psycopg
from dotenv import load_dotenv
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb

load_dotenv()


class NeonStore:
    """Neon persistence for temporary discoveries and permanent published events."""

    def __init__(self):
        self.database_url = os.getenv("DATABASE_URL")
        if not self.database_url:
            raise RuntimeError("DATABASE_URL is missing from python-discovery/.env")

    def _connect(self):
        return psycopg.connect(
            self.database_url,
            row_factory=dict_row,
            connect_timeout=15,
        )

    @staticmethod
    def event_fingerprint(event):
        parts = [
            event.get("title", ""),
            event.get("event_date", ""),
            event.get("city", ""),
        ]
        raw = "|".join(str(x or "") for x in parts).lower()
        normal = re.sub(r"[^\w|]+", " ", raw, flags=re.UNICODE)
        return hashlib.md5(normal.encode("utf-8")).hexdigest()

    @staticmethod
    def _scalar_value(value):
        if value is None:
            return None

        if isinstance(value, dict):
            return (
                value.get("name")
                or value.get("url")
                or value.get("text")
                or json.dumps(value, ensure_ascii=False)
            )

        if isinstance(value, list):
            return ", ".join(str(item) for item in value)

        return value

    def start_discovery_session(self, target_age, location, batch_size):
        """Start a discovery session while keeping temporary discoveries available for session-level deduplication."""
        with self._connect() as connection:
            with connection.cursor() as cursor:
                cursor.execute(
                    """
                    INSERT INTO discovery_sessions (
                        status,
                        target_age,
                        location,
                        batch_size,
                        search_settings
                    )
                    VALUES ('running', %s, %s, %s, %s)
                    RETURNING id
                    """,
                    (
                        target_age,
                        location,
                        batch_size,
                        Jsonb(
                            {
                                "search_provider": os.getenv(
                                    "SEARCH_PROVIDER", "ddgs"
                                ),
                                "ai_provider": os.getenv(
                                    "AI_PROVIDER", "heuristic"
                                ),
                            }
                        ),
                    ),
                )
                return cursor.fetchone()["id"]

    def get_published_fingerprints(self):
        with self._connect() as connection:
            with connection.cursor() as cursor:
                cursor.execute(
                    """
                    SELECT md5(
                        lower(
                            regexp_replace(
                                coalesce(title, '') || '|' ||
                                coalesce(event_date::text, '') || '|' ||
                                coalesce(city, ''),
                                '[^[:alnum:]|]+',
                                ' ',
                                'g'
                            )
                        )
                    ) AS fingerprint
                    FROM events
                    WHERE status = 'Published'
                    """
                )
                return {row["fingerprint"] for row in cursor.fetchall()}

    def get_temporary_fingerprints(self):
        with self._connect() as connection:
            with connection.cursor() as cursor:
                cursor.execute(
                    """
                    SELECT md5(
                        lower(
                            regexp_replace(
                                coalesce(title, '') || '|' ||
                                coalesce(event_date::text, '') || '|' ||
                                coalesce(city, ''),
                                '[^[:alnum:]|]+',
                                ' ',
                                'g'
                            )
                        )
                    ) AS fingerprint
                    FROM event_discoveries
                    """
                )
                return {row["fingerprint"] for row in cursor.fetchall()}

    def save_event(self, event, session_id=None):
        if not event.get("title") or not event.get("source_url"):
            return "skipped"

        payload = {
            k: v for k, v in event.items()
            if k != "search_text"
        }

        fingerprint = self.event_fingerprint(event)

        values = {
            "title": self._scalar_value(event.get("title")),
            "description": self._scalar_value(event.get("description")),
            "city": self._scalar_value(event.get("city")),
            "event_date": self._scalar_value(event.get("event_date")),
            "start_time": self._scalar_value(event.get("start_time")),
            "end_time": self._scalar_value(event.get("end_time")),
            "venue": self._scalar_value(event.get("venue")),
            "address": self._scalar_value(event.get("address")),
            "price": self._scalar_value(event.get("price")),
            "price_type": self._scalar_value(
                event.get("price_type", "unknown")
            ),
            "age_minimum": self._scalar_value(event.get("age_minimum")),
            "age_maximum": self._scalar_value(event.get("age_maximum")),
            "organizer": self._scalar_value(event.get("organizer")),
            "source_name": self._scalar_value(event.get("source_name")),
            "source_url": self._scalar_value(event.get("source_url")),
            "ticket_url": self._scalar_value(event.get("ticket_url")),
            "organizer_source_url": self._scalar_value(
                event.get("organizer_source_url")
            ),
            "original_platform": self._scalar_value(
                event.get("original_platform")
            ),
            "discovered_categories": Jsonb(
                event.get("discovered_categories") or []
            ),
            "relevance_category": self._scalar_value(
                event.get("relevance_category", "uncertain")
            ),
            "relevance_reason": self._scalar_value(
                event.get("relevance_reason")
            ),
            "recommended_category": self._scalar_value(
                event.get("recommended_category")
            ),
            "category_reason": self._scalar_value(
                event.get("category_reason")
            ),
            "event_payload": Jsonb(payload),
            "image_url": self._scalar_value(event.get("image_url")),
        }

        with self._connect() as connection:
            with connection.cursor() as cursor:
                cursor.execute(
                    """
                    INSERT INTO event_discoveries (
                        title,
                        description,
                        city,
                        event_date,
                        start_time,
                        end_time,
                        venue,
                        address,
                        price,
                        price_type,
                        age_minimum,
                        age_maximum,
                        organizer,
                        source_name,
                        source_url,
                        ticket_url,
                        organizer_source_url,
                        original_platform,
                        discovered_categories,
                        relevance_category,
                        relevance_reason,
                        recommended_category,
                        category_reason,
                        event_payload,
                        image_url
                    )
                    VALUES (
                        %(title)s,
                        %(description)s,
                        %(city)s,
                        %(event_date)s,
                        %(start_time)s,
                        %(end_time)s,
                        %(venue)s,
                        %(address)s,
                        %(price)s,
                        %(price_type)s,
                        %(age_minimum)s,
                        %(age_maximum)s,
                        %(organizer)s,
                        %(source_name)s,
                        %(source_url)s,
                        %(ticket_url)s,
                        %(organizer_source_url)s,
                        %(original_platform)s,
                        %(discovered_categories)s,
                        %(relevance_category)s,
                        %(relevance_reason)s,
                        %(recommended_category)s,
                        %(category_reason)s,
                        %(event_payload)s,
                        %(image_url)s
                    )
                    ON CONFLICT (source_url) DO NOTHING
                    RETURNING id
                    """,
                    values,
                )

                row = cursor.fetchone()

                if not row:
                    return "duplicate"

                if session_id:
                    cursor.execute(
                        """
                        INSERT INTO discovery_session_events (
                            session_id,
                            discovery_id
                        )
                        VALUES (%s, %s)
                        ON CONFLICT DO NOTHING
                        """,
                        (session_id, row["id"]),
                    )

                cursor.execute(
                    """
                    SELECT id
                    FROM discovery_sources
                    WHERE name = %s
                    LIMIT 1
                    """,
                    (values["source_name"],),
                )

                source_row = cursor.fetchone()
                source_id = source_row["id"] if source_row else None

                cursor.execute(
                    """
                    INSERT INTO discovery_event_sources (
                        discovery_id,
                        source_id,
                        source_url,
                        source_role,
                        is_official
                    )
                    VALUES (%s, %s, %s, 'discovery', %s)
                    ON CONFLICT DO NOTHING
                    """,
                    (
                        row["id"],
                        source_id,
                        values["source_url"],
                        event.get("source_type") == "official_organizer",
                    ),
                )

                cursor.execute(
                    """
                    INSERT INTO event_exclusion_registry (
                        fingerprint,
                        source_url,
                        reason
                    )
                    VALUES (%s, %s, 'discovered')
                    ON CONFLICT DO NOTHING
                    """,
                    (fingerprint, values["source_url"]),
                )

                return "saved"

    def get_enabled_sources(self, source_type=None):
        with self._connect() as connection:
            with connection.cursor() as cursor:
                if source_type:
                    cursor.execute(
                        """
                        SELECT
                            name,
                            source_type AS type,
                            base_url AS url,
                            listing_urls,
                            enabled,
                            priority
                        FROM discovery_sources
                        WHERE enabled = TRUE
                          AND source_type = %s
                        ORDER BY priority, name
                        """,
                        (source_type,),
                    )
                else:
                    cursor.execute(
                        """
                        SELECT
                            name,
                            source_type AS type,
                            base_url AS url,
                            listing_urls,
                            enabled,
                            priority
                        FROM discovery_sources
                        WHERE enabled = TRUE
                        ORDER BY priority, name
                        """
                    )

                rows = cursor.fetchall()
                return [dict(row) for row in rows]

    def complete_discovery_session(self, session_id, stats, errors=None):
        with self._connect() as connection:
            with connection.cursor() as cursor:
                cursor.execute(
                    """
                    UPDATE discovery_sessions
                    SET
                        status = 'completed',
                        stats = %s,
                        error_message = %s,
                        completed_at = NOW()
                    WHERE id = %s
                    """,
                    (
                        Jsonb(stats),
                        "\n".join(errors or [])[:4000] or None,
                        session_id,
                    ),
                )

    def cleanup_temporary_discoveries(self):
        """Remove temporary discovery rows. Published events remain in the permanent events table."""
        with self._connect() as connection:
            with connection.cursor() as cursor:
                cursor.execute("DELETE FROM event_discoveries")
                return cursor.rowcount

    def fail_discovery_session(self, session_id, error):
        with self._connect() as connection:
            with connection.cursor() as cursor:
                cursor.execute(
                    """
                    UPDATE discovery_sessions
                    SET
                        status = 'failed',
                        error_message = %s,
                        completed_at = NOW()
                    WHERE id = %s
                    """,
                    (str(error)[:4000], session_id),
                )