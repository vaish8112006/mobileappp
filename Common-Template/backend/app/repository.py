"""Supabase PostgREST repository forwarding the user's JWT so RLS enforces isolation."""

from typing import Any
from fastapi import HTTPException, status
import httpx

from .auth import AuthenticatedUser
from .config import Settings


class SupabaseRepository:
    def __init__(self, settings: Settings, user: AuthenticatedUser) -> None:
        self.base_url = settings.supabase_url.rstrip("/")
        self.anon_key = settings.supabase_anon_key
        self.user = user

    def _headers(self, prefer: str = "return=representation") -> dict[str, str]:
        if not self.base_url or not self.anon_key:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Supabase is not configured on the backend.",
            )
        return {
            "apikey": self.anon_key,
            "Authorization": f"Bearer {self.user.access_token}",
            "Content-Type": "application/json",
            "Prefer": prefer,
        }

    async def request(
        self,
        method: str,
        path: str,
        *,
        params: dict[str, str] | None = None,
        json: dict[str, Any] | None = None,
        prefer: str = "return=representation",
    ) -> Any:
        url = f"{self.base_url}/rest/v1/{path.lstrip('/')}"
        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                res = await client.request(
                    method,
                    url,
                    headers=self._headers(prefer),
                    params=params,
                    json=json,
                )
        except httpx.TimeoutException as exc:
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail="The database request timed out. Please try again.",
            ) from exc
        except httpx.HTTPError as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="The database service is temporarily unavailable.",
            ) from exc
        if res.status_code >= 400:
            raise HTTPException(
                status_code=res.status_code if res.status_code < 500 else status.HTTP_502_BAD_GATEWAY,
                detail=f"Database request failed ({res.status_code}).",
            )
        if res.status_code == 204 or not res.content:
            return None
        return res.json()

    async def rpc(self, function_name: str, payload: dict[str, Any] | None = None) -> None:
        url = f"{self.base_url}/rest/v1/rpc/{function_name}"
        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                res = await client.post(url, headers=self._headers(), json=payload or {})
        except httpx.TimeoutException as exc:
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail="The account action timed out. Please try again.",
            ) from exc
        except httpx.HTTPError as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="The database service is temporarily unavailable.",
            ) from exc
        if res.status_code >= 400:
            raise HTTPException(
                status_code=res.status_code if res.status_code < 500 else status.HTTP_502_BAD_GATEWAY,
                detail=f"Account action failed ({res.status_code}).",
            )
