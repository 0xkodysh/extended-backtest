"""
Configuration endpoints router.
"""

import logging
from datetime import UTC, datetime
from fastapi import APIRouter, HTTPException

from strategies.config import CONFIG, STRATEGIES
from strategies.models import ParameterRange

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/trading", tags=["trading-config"])


def calculate_total_combinations(parameter_ranges: dict[str, ParameterRange]) -> int:
    """Calculate total number of parameter combinations."""
    total = 1
    for param_name, param_range in parameter_ranges.items():
        # Calculate steps count for this parameter
        range_size = param_range.max - param_range.min
        steps_count = int(range_size / param_range.step) + 1
        total *= steps_count

        # Safety check to prevent excessive calculations
        if total > 10000000:
            logger.warning(f"⚠️ Parameter combinations exceed 10M at parameter {param_name}: {total}")
            break

    return total


@router.get("/strategies/config/optimization-metrics")
async def get_optimization_metrics():
    """Get available optimization metrics."""
    return {
        "metrics": [
            {"key": "sharpe_ratio", "name": "Sharpe Ratio", "description": "Risk-adjusted returns"},
            {"key": "total_return_pct", "name": "Total Return %", "description": "Total percentage return"},
            {"key": "max_drawdown_pct", "name": "Max Drawdown %", "description": "Maximum drawdown", "inverse": True},
            {"key": "win_rate_pct", "name": "Win Rate %", "description": "Percentage of winning trades"},
            {"key": "profit_factor", "name": "Profit Factor", "description": "Gross profit / Gross loss"},
            {"key": "calmar_ratio", "name": "Calmar Ratio", "description": "Annual return / Max drawdown"},
            {"key": "total_trades", "name": "Total Trades", "description": "Number of trades executed"},
        ]
    }


@router.get("/strategies/config/timeframes")
async def get_timeframe_options():
    """Get available timeframe options."""
    return {
        "timeframes": [
            {"value": "PT1M", "label": "1 minute"},
            {"value": "PT5M", "label": "5 minutes"},
            {"value": "PT15M", "label": "15 minutes"},
            {"value": "PT30M", "label": "30 minutes"},
            {"value": "PT1H", "label": "1 hour"},
            {"value": "PT2H", "label": "2 hours"},
            {"value": "PT4H", "label": "4 hours"},
            {"value": "P1D", "label": "1 day"},
        ]
    }


@router.get("/strategies/config/position-sizing")
async def get_position_sizing_options():
    """Get available position sizing options."""
    return {
        "position_sizing_options": [
            {"value": "fixed", "label": "Fixed size"},
            {"value": "percent", "label": "Percent of capital"},
            {"value": "kelly", "label": "Kelly criterion"},
            {"value": "volatility", "label": "Based on volatility"},
        ]
    }


@router.post("/optimization/estimate-combinations")
async def estimate_combinations(parameter_ranges: dict[str, ParameterRange]):
    """Estimate total number of parameter combinations before running optimization."""
    try:
        total_combinations = calculate_total_combinations(parameter_ranges)

        # Performance estimation
        if total_combinations <= 100:
            estimated_time = "< 30 seconds"
            performance_level = "fast"
        elif total_combinations <= 1000:
            estimated_time = "30 seconds - 2 minutes"
            performance_level = "medium"
        elif total_combinations <= 10000:
            estimated_time = "2 - 10 minutes"
            performance_level = "slow"
        elif total_combinations <= 100000:
            estimated_time = "10 - 60 minutes"
            performance_level = "very_slow"
        else:
            estimated_time = "> 1 hour"
            performance_level = "extremely_slow"

        # Parameter breakdown
        parameter_details = {}
        for param_name, param_range in parameter_ranges.items():
            steps = int((param_range.max - param_range.min) / param_range.step) + 1
            parameter_details[param_name] = {
                "steps": steps,
                "range": f"{param_range.min} to {param_range.max} (step: {param_range.step})",
            }

        return {
            "total_combinations": total_combinations,
            "estimated_time": estimated_time,
            "performance_level": performance_level,
            "parameter_details": parameter_details,
            "recommendations": {
                "max_recommended": 1000000,
                "optimal_range": "1000-100000 combinations for best performance balance",
            },
        }

    except Exception as e:
        logger.error(f"Error estimating combinations: {str(e)}")
        raise HTTPException(status_code=400, detail=f"Invalid parameter ranges: {str(e)}")


@router.get("/strategies/")
async def get_strategies():
    """Get available trading strategies with full configuration."""
    return {"strategies": STRATEGIES}


@router.get("/strategies/{strategy_id}")
async def get_strategy(strategy_id: str):
    """Get specific strategy details."""
    strategy = next((s for s in STRATEGIES if s["id"] == strategy_id), None)
    if not strategy:
        raise HTTPException(status_code=404, detail="Strategy not found")
    return strategy


@router.get("/config")
async def get_centralized_config():
    """Get centralized configuration for all forms and components."""
    return {"config": CONFIG}


@router.get("/config/{section}")
async def get_config_section(section: str):
    """Get configuration for a specific section."""
    if section not in CONFIG:
        raise HTTPException(status_code=404, detail=f"Config section '{section}' not found")
    return {"config": CONFIG[section]}


@router.get("/timeframe-limits")
async def get_timeframe_limits():
    """Get optimal limits for all timeframes."""
    from services.market_data import OPTIMAL_TIMEFRAME_LIMITS, get_optimal_start_date

    TIMEFRAME_OPTIONS = [
        {"value": "PT1M", "label": "1 minute"},
        {"value": "PT5M", "label": "5 minutes"},
        {"value": "PT15M", "label": "15 minutes"},
        {"value": "PT30M", "label": "30 minutes"},
        {"value": "PT1H", "label": "1 hour"},
        {"value": "PT2H", "label": "2 hours"},
        {"value": "PT4H", "label": "4 hours"},
        {"value": "P1D", "label": "1 day"},
    ]

    limits = {}
    for timeframe, days in OPTIMAL_TIMEFRAME_LIMITS.items():
        optimal_start = get_optimal_start_date(timeframe)

        tf_option = next((tf for tf in TIMEFRAME_OPTIONS if tf["value"] == timeframe), None)
        label = tf_option["label"] if tf_option else timeframe

        limits[timeframe] = {
            "days": days,
            "label": label,
            "optimal_start_date": optimal_start.isoformat(),
            "description": f"Last {days} days",
        }

    return {"limits": limits, "current_date": datetime.now(UTC).isoformat()}