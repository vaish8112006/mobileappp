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
        async with httpx.AsyncClient(timeout=15.0) as client:
            res = await client.request(
                method,
                url,
                headers=self._headers(prefer),
                params=params,
                json=json,
            )
        if res.status_code >= 400:
            raise HTTPException(
                status_code=res.status_code,
                detail=f"Database request failed ({res.status_code}).",
            )
        if res.status_code == 204 or not res.content:
            return None
        return res.json()

    async def rpc(self, function_name: str) -> None:
        url = f"{self.base_url}/rest/v1/rpc/{function_name}"
        async with httpx.AsyncClient(timeout=15.0) as client:
            res = await client.post(url, headers=self._headers(), json={})
        if res.status_code >= 400:
            raise HTTPException(
                status_code=res.status_code,
                detail=f"Account action failed ({res.status_code}).",
            )
