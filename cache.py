"""Redis, once the project has one (Settings > Redis on Shipyard).

Shipyard then sets REDIS_URL (and REDIS_HOST, REDIS_PORT, REDIS_PASSWORD).
It holds 96 MB: use it for caches, sessions and queues, not for records.
The app works without it, so this example only counts visits there.
"""

import logging
import os

import redis

TIMEOUT_SECONDS = 2
log = logging.getLogger("app")
# One client for the whole app: it keeps its connections and reuses them.
client = redis.Redis.from_url(os.environ["REDIS_URL"], socket_timeout=TIMEOUT_SECONDS) if "REDIS_URL" in os.environ else None


def count_visit() -> int | None:
    """Adds one to the visit counter; None when there is no Redis to ask."""
    if client is None:
        return None
    try:
        return client.incr("visits")
    except redis.RedisError as error:
        log.warning("Redis did not answer: %s", error)
        return None
