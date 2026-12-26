"""The visit counter on the home page, kept in the project's Redis."""

import logging

from django.conf import settings
from django.core.cache import cache
from redis import RedisError

KEY = "visits"
log = logging.getLogger(__name__)


def count_visit() -> int | None:
    """Adds one to the visit counter; None when there is no Redis to ask."""
    if not settings.REDIS_URL:
        return None
    try:
        cache.add(KEY, 0, timeout=None)  # made once; timeout=None: it never expires
        return cache.incr(KEY)
    except RedisError as error:
        log.warning("Redis did not answer: %s", error)
        return None
