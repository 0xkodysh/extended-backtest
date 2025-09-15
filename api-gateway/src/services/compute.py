"""
Compute Service - Proxy to compute service for backtest and optimization.
"""

import httpx
import uuid
from typing import Any, Dict
from fastapi import HTTPException

from core.utils import get_logger

logger = get_logger()

# Compute service base URL
COMPUTE_BASE_URL = "http://compute:4002"


class ComputeService:
    """Service for proxying requests to compute service."""

    def __init__(self):
        self.base_url = COMPUTE_BASE_URL

    async def proxy_request(self, endpoint: str, request_data: Dict[str, Any], headers: Dict[str, str] | None = None) -> Dict[str, Any]:
        """Proxy request to compute service."""
        url = f"{self.base_url}{endpoint}"

        req_headers = {"Content-Type": "application/json"}
        if headers:
            req_headers.update(headers)

        async with httpx.AsyncClient(timeout=600.0) as client:
            try:
                logger.info(f"🔄 Proxying to {url}")
                response = await client.post(url, json=request_data, headers=req_headers)
                response.raise_for_status()
                return response.json()
            except httpx.HTTPStatusError as e:
                logger.error(f"❌ Compute service error {e.response.status_code}: {e.response.text}")
                raise HTTPException(
                    status_code=e.response.status_code,
                    detail=f"Compute service error: {e.response.text}"
                )
            except Exception as e:
                logger.error(f"❌ Proxy error: {str(e)}")
                raise HTTPException(status_code=500, detail=f"Proxy error: {str(e)}")

    async def run_backtest(self, request_data: Dict[str, Any], request_id: str | None = None) -> Dict[str, Any]:
        """Run backtest on compute service."""
        if not request_id:
            request_id = str(uuid.uuid4())
        
        # Simple logging for debugging
        if "position_size_pct" in request_data:
            logger.info(f"🔧 Backtest position_size_pct: {request_data['position_size_pct']}%")
        
        headers = {"X-Request-Id": request_id}
        return await self.proxy_request("/api/v1/backtest", request_data, headers)

    async def run_optimization(self, request_data: Dict[str, Any], request_id: str | None = None) -> Dict[str, Any]:
        """Run optimization on compute service."""
        if not request_id:
            request_id = str(uuid.uuid4())
        
        headers = {"X-Request-Id": request_id}
        return await self.proxy_request("/api/v1/optimization", request_data, headers)


# Global compute service instance
compute_service = ComputeService()