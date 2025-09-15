"""
Storage Service - File-based persistence for runs (JSON).
"""

import json
import os
from datetime import datetime
from pathlib import Path
from typing import Any, Dict

from core.utils import get_logger

logger = get_logger()


class StorageService:
    """Service for storing run results as JSON files."""

    def __init__(self):
        self.base_dir = Path(os.getenv("X10_RUNS_DIR", "runs"))

    def _ensure_dir(self, folder: str) -> Path:
        """Ensure directory exists."""
        dir_path = self.base_dir / folder
        dir_path.mkdir(parents=True, exist_ok=True)
        return dir_path

    def save_run_data(self, folder: str, payload: Dict[str, Any], prefix: str) -> str:
        """Save run data to JSON file for debugging and analysis (excluding large arrays)."""
        try:
            runs_dir = self._ensure_dir(folder)
            
            timestamp = datetime.now().strftime("%Y%m%dT%H%M%S")
            market = payload.get("market", "").replace("/", "-")
            strategy = payload.get("strategy", "")
            
            filename = f"{prefix}_{timestamp}_{strategy}_{market}.json"
            filepath = runs_dir / filename
            
            # Create a clean copy excluding large data arrays
            clean_payload = payload.copy()
            
            # Remove large arrays to keep files manageable for comparison
            large_keys_to_remove = ["candles", "trades", "equity_curve", "all_results"]
            for key in large_keys_to_remove:
                if key in clean_payload:
                    array_length = len(clean_payload[key]) if isinstance(clean_payload[key], list) else "unknown"
                    clean_payload[key] = f"<removed_for_storage: {array_length} items>"
                    
            # Also clean nested request data if present
            if "request" in clean_payload:
                for key in large_keys_to_remove:
                    if key in clean_payload["request"]:
                        array_length = len(clean_payload["request"][key]) if isinstance(clean_payload["request"][key], list) else "unknown"
                        clean_payload["request"][key] = f"<removed_for_storage: {array_length} items>"
            
            with open(filepath, "w") as f:
                json.dump(clean_payload, f, indent=2)
                
            logger.info(f"💾 Saved clean run data: {filepath}")
            return str(filepath)
        except Exception as e:
            logger.error(f"❌ Failed to save run data: {str(e)}")
            return ""

    def list_runs(self, folder: str, limit: int = 50) -> list[dict[str, Any]]:
        """List recent runs from JSON folder."""
        runs_dir = self.base_dir / folder
        if not runs_dir.exists():
            return []
            
        files = sorted(runs_dir.glob("*.json"), key=lambda p: p.stat().st_mtime, reverse=True)[: max(0, limit)]
        items: list[dict[str, Any]] = []
        
        for filepath in files:
            try:
                with open(filepath, "r", encoding="utf-8") as f:
                    data = json.load(f)
                    data["_file"] = str(filepath)
                    items.append(data)
            except Exception as e:
                logger.warning(f"Failed to read run file {filepath}: {e}")
                
        return items


# Global storage service instance
storage_service = StorageService()