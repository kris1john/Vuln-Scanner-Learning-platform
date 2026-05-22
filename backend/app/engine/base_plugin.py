from abc import ABC, abstractmethod
from collections.abc import Callable, Coroutine
from typing import Any

import aiohttp


class BasePlugin(ABC):
    @property
    @abstractmethod
    def name(self) -> str:
        """Unique plugin name, e.g. 'xss', 'headers'."""

    @property
    @abstractmethod
    def description(self) -> str:
        """Human-readable description."""

    @abstractmethod
    async def scan(
        self,
        target_url: str,
        session: aiohttp.ClientSession,
        progress_callback: Callable[[int, str], Coroutine[Any, Any, None]] | None = None,
    ) -> list[dict[str, Any]]:
        """Run the scan and return a list of vulnerability dicts."""
