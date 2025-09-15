"""
Strategy configurations and parameters.
"""
import os


# Configuration for all forms and components
CONFIG = {
    # Backtest configuration
    "backtest": {
        "initial_capital": {"type": "int", "default": 50000, "min": 1000, "max": 1000000, "step": 1000, "description": "Initial capital ($)"},
        "commission_pct": {"type": "float", "default": 0.025, "min": 0.0, "max": 1.0, "step": 0.001, "description": "Commission (%)"},
        "slippage_pct": {"type": "float", "default": 0.01, "min": 0.0, "max": 2.0, "step": 0.01, "description": "Slippage (%)"},
        "maker_fee": {"type": "float", "default": 0.025, "min": 0.0, "max": 1.0, "step": 0.001, "description": "Maker fee (%)"},
        "taker_fee": {"type": "float", "default": 0.025, "min": 0.0, "max": 1.0, "step": 0.001, "description": "Taker fee (%)"},
        "funding_rate": {"type": "float", "default": 0.01, "min": -1.0, "max": 1.0, "step": 0.001, "description": "Funding rate (%)"},
        "max_positions": {"type": "int", "default": 3, "min": 1, "max": 10, "description": "Maximum positions"},
        "leverage": {"type": "int", "default": 1, "min": 1, "max": 100, "description": "Leverage"},
        "max_drawdown_pct": {"type": "float", "default": 20.0, "min": 5.0, "max": 50.0, "step": 5.0, "description": "Maximum drawdown (%)"},
    },
    
    # Risk management configuration
    "risk_management": {
        "stop_loss_pct": {"type": "float", "default": 2.0, "min": 0.1, "max": 10.0, "step": 0.5, "description": "Stop loss (%)"},
        "take_profit_pct": {"type": "float", "default": 4.0, "min": 0.1, "max": 20.0, "step": 1.0, "description": "Take profit (%)"},
        "risk_per_trade_pct": {"type": "float", "default": 1.0, "min": 0.1, "max": 10.0, "step": 0.5, "description": "Risk per trade (%)"},
        "position_size_pct": {"type": "float", "default": 2.0, "min": 0.1, "max": 100.0, "step": 5.0, "description": "Position size (%)"},
    },
    
    # Optimization configuration
    "optimization": {
        "initial_capital": {"type": "int", "default": 10000, "min": 1000, "max": 1000000, "step": 1000, "description": "Initial capital ($)"},
        "min_trades": {"type": "int", "default": 10, "min": 1, "max": 100, "description": "Minimum trades"},
        "max_combinations": {"type": "int", "default": int(os.getenv("X10_MAX_OPTIMIZATION_COMBINATIONS", 2500)), "min": 10, "max": int(os.getenv("X10_MAX_OPTIMIZATION_COMBINATIONS", 10000)), "step": 100, "description": "Maximum combinations"},
        "commission_pct": {"type": "float", "default": 0.025, "min": 0.0, "max": 2.0, "step": 0.01, "description": "Commission (%)"},
        "slippage_pct": {"type": "float", "default": 0.1, "min": 0.0, "max": 5.0, "step": 0.05, "description": "Slippage (%)"},
        "include_funding": {"type": "bool", "default": True, "description": "Include funding rates"},
        "workers": {"type": "int", "default": 4, "min": 1, "max": 12, "description": "Number of workers"},
    },
    
    # Strategies and their parameters
    "strategies": {
        "rsi_mean_reversion": {
            "parameters": {
                "rsi_period": {"type": "int", "default": 14, "min": 5, "max": 50, "description": "RSI period"},
                "rsi_oversold": {
                    "type": "float",
                    "default": 30.0,
                    "min": 10.0,
                    "max": 40.0,
                    "step": 0.1,
                    "description": "Oversold level",
                },
                "rsi_overbought": {
                    "type": "float",
                    "default": 70.0,
                    "min": 60.0,
                    "max": 90.0,
                    "step": 0.1,
                    "description": "Overbought level",
                },
            }
        },
        "bollinger_bands": {
            "parameters": {
                "bb_period": {
                    "type": "int",
                    "default": 20,
                    "min": 10,
                    "max": 50,
                    "description": "Moving average period",
                },
                "bb_std_dev": {
                    "type": "float",
                    "default": 2.0,
                    "min": 1.0,
                    "max": 3.0,
                    "step": 0.1,
                    "description": "Number of standard deviations",
                },
            }
        },
        "ma_cross": {
            "parameters": {
                "fast_ma_period": {
                    "type": "int",
                    "default": 10,
                    "min": 5,
                    "max": 50,
                    "description": "Fast moving average period",
                },
                "slow_ma_period": {
                    "type": "int",
                    "default": 30,
                    "min": 10,
                    "max": 200,
                    "description": "Slow moving average period",
                },
            }
        },
    }
}

STRATEGIES = [
    {
        "id": "rsi_mean_reversion",
        "name": "RSI Mean Reversion",
        "display_name": "RSI Mean Reversion",
        "description": "Mean reversion strategy based on RSI indicator",
        "supported_engines": ["compute"],
        "strategy_name": "rsi",
        "parameters": {
            "rsi_period": {"type": "int", "default": 14, "min": 5, "max": 50, "description": "RSI period"},
            "rsi_oversold": {
                "type": "float",
                "default": 30.0,
                "min": 10.0,
                "max": 40.0,
                "step": 1.0,
                "description": "Oversold level",
            },
            "rsi_overbought": {
                "type": "float",
                "default": 70.0,
                "min": 60.0,
                "max": 90.0,
                "step": 1.0,
                "description": "Overbought level",
            },
        },
    },
    {
        "id": "bollinger_bands",
        "name": "Bollinger Bands",
        "display_name": "Bollinger Bands",
        "description": "Strategy based on Bollinger Bands",
        "supported_engines": ["compute"],
        "strategy_name": "bollinger",
        "parameters": {
            "bb_period": {
                "type": "int",
                "default": 20,
                "min": 10,
                "max": 50,
                "description": "Moving average period",
            },
            "bb_std_dev": {
                "type": "float",
                "default": 2.0,
                "min": 1.0,
                "max": 3.0,
                "step": 1.0,
                "description": "Number of standard deviations",
            },
        },
    },
    {
        "id": "ma_cross",
        "name": "Moving Average Cross",
        "display_name": "MA Cross",
        "description": "Moving average crossover strategy",
        "supported_engines": ["compute"],
        "strategy_name": "ma_cross",
        "parameters": {
            "ma_fast_period": {"type": "int", "default": 10, "min": 5, "max": 20, "description": "Fast MA period"},
            "ma_slow_period": {"type": "int", "default": 30, "min": 20, "max": 100, "description": "Slow MA period"},
        },
    },
    {
        "id": "macd",
        "name": "MACD",
        "display_name": "MACD",
        "description": "Strategy based on MACD indicator",
        "supported_engines": ["compute"],
        "strategy_name": "macd",
        "parameters": {
            "macd_fast_period": {"type": "int", "default": 12, "min": 5, "max": 20, "description": "Fast EMA period"},
            "macd_slow_period": {"type": "int", "default": 26, "min": 20, "max": 50, "description": "Slow EMA period"},
            "macd_signal_period": {"type": "int", "default": 9, "min": 5, "max": 15, "description": "Signal line period"},
        },
    },
]
