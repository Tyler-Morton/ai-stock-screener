import time
from typing import Any, Optional


class TTLCache:
    def __init__(self):
        self._store: dict[str, tuple[Any, float]] = {}

    def get(self, key: str) -> Optional[Any]:
        if key not in self._store:
            return None
        value, expiry = self._store[key]
        if time.time() > expiry:
            del self._store[key]
            return None
        return value

    def set(self, key: str, value: Any, ttl_seconds: int) -> None:
        self._store[key] = (value, time.time() + ttl_seconds)

    def clear(self) -> None:
        self._store.clear()

    def delete(self, key: str) -> None:
        self._store.pop(key, None)

    def size(self) -> int:
        now = time.time()
        # prune expired
        expired = [k for k, (_, exp) in self._store.items() if now > exp]
        for k in expired:
            del self._store[k]
        return len(self._store)


# TTL constants (seconds)
STOCK_DATA_TTL = 15 * 60       # 15 minutes
INDICATOR_TTL = 5 * 60         # 5 minutes
SP500_SYMBOLS_TTL = 24 * 60 * 60  # 24 hours

cache = TTLCache()
