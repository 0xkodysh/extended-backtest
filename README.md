# X10 Backtest System

A high-performance, microservices-based trading backtest system for X10 Exchange. Built with modern technologies including React, FastAPI, Rust, and TimescaleDB.

## 🚀 Features

- **Real-time Strategy Backtesting**: Test trading strategies with historical data
- **Strategy Optimization**: Multi-parameter optimization with heatmap visualization
- **High-Performance Computing**: Rust-powered compute engine for intensive calculations
- **Modern Web Interface**: React-based dashboard with interactive charts
- **Time-Series Database**: TimescaleDB for efficient historical data storage
- **Microservices Architecture**: Scalable, containerized services
- **X10 Exchange Integration**: Direct API integration for live data parsing

## 🏗️ Architecture

The system consists of 5 main services:

```
┌─────────────┐    ┌──────────────┐    ┌─────────────┐
│   Client    │◄──►│ API Gateway  │◄──►│  Compute    │
│ React/Vite  │    │ FastAPI/Python│    │    Rust     │
└─────────────┘    └──────┬───────┘    └─────────────┘
                          │
                          ▼
                   ┌──────────────┐    ┌─────────────┐
                   │   Parser     │◄──►│ TimescaleDB │
                   │ FastAPI/Python│    │ PostgreSQL  │
                   └──────────────┘    └─────────────┘
```

- **Client**: Modern React frontend with trading charts and strategy optimization UI
- **API Gateway**: Central FastAPI service coordinating all operations
- **Compute Service**: High-performance Rust service for backtesting and calculations
- **Parser Service**: X10 exchange data parsing and synchronization
- **Database**: TimescaleDB for time-series trading data storage

## 🛠️ Tech Stack

### Frontend

- **React 19** with TypeScript
- **Vite** for fast development and building
- **Tailwind CSS** + **shadcn/ui** for modern styling
- **Radix UI** primitives for accessibility
- **ApexCharts** & **Lightweight Charts** for data visualization

### Backend

- **FastAPI** (Python 3.11+) for API services
- **Rust** with Actix-web for high-performance computing
- **TimescaleDB** (PostgreSQL) for time-series data
- **Docker Compose** for orchestration

### Development Tools

- **ruff** for Python linting and formatting
- **mypy** for Python type checking
- **ESLint** for TypeScript linting
- **Cargo** for Rust development

## 🚦 Quick Start

### Prerequisites

- Docker and Docker Compose
- Node.js 18+ (for local frontend development)
- Python 3.11+ (for local API development)
- Rust 1.70+ (for local compute development)

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/x10-backtest.git
cd x10-backtest
```

### 2. Environment Setup

```bash
# Copy environment template
cp .env.example .env

# Edit .env with your configuration
# Add X10 Exchange API credentials if needed
# Configure optimization settings:
# X10_MAX_OPTIMIZATION_COMBINATIONS=5000  # Maximum parameter combinations (default: 2500)
```

### 3. Start the System

```bash
# Start all services in development mode
make dev-up

# Check service status
make status

# View logs
make logs
```

### 4. Access the Application

- **Frontend**: http://localhost:4000
- **API Gateway**: http://localhost:4001
- **Compute Service**: http://localhost:4002
- **Parser Service**: http://localhost:4003
- **Database**: localhost:5432

## 🔧 Development

### Environment Commands

```bash
# Development
make dev-up          # Start all services
make dev-down        # Stop all services
make dev-restart     # Restart all services
make dev-rebuild     # Rebuild and restart
make dev-reload      # Full rebuild without cache

# Production
make prod-up         # Start production environment
make prod-down       # Stop production environment

# Monitoring
make status          # Show container status
make logs            # Show logs (follow mode)
make clean           # Clean unused Docker resources
```

### Service Development

#### Frontend (React/Vite)

```bash
cd client
npm install
npm run dev          # Development server
npm run build        # Build for production
npm run lint         # Run ESLint
```

#### API Gateway (Python)

```bash
cd api-gateway
ruff check src/      # Lint code
ruff format src/     # Format code
mypy src/           # Type check
pytest              # Run tests
```

#### Compute Service (Rust)

```bash
cd compute
cargo build         # Build
cargo run           # Run locally
cargo test          # Run tests
cargo check         # Quick compile check
```

#### Parser Service (Python)

```bash
cd parser
# Same commands as API Gateway
ruff check src/
ruff format src/
mypy src/
pytest
```

## 📊 Usage

### Running Backtests

1. **Select Strategy**: Choose from built-in strategies (RSI, MACD, Bollinger Bands, etc.)
2. **Configure Parameters**: Set strategy parameters and trading settings
3. **Select Market & Timeframe**: Choose trading pair and date range
4. **Run Backtest**: Execute backtest and analyze results
5. **View Results**: Interactive charts showing equity curve, trades, and statistics

### Strategy Optimization

1. **Parameter Ranges**: Define optimization ranges for strategy parameters
2. **Optimization Settings**: Configure optimization constraints and objectives
3. **Run Optimization**: Execute multi-parameter optimization
4. **Heatmap Analysis**: Visualize results with interactive heatmaps
5. **Best Parameters**: Identify optimal parameter combinations

**Performance Configuration:**
- Default limit: 2,500 parameter combinations
- Configurable via `X10_MAX_OPTIMIZATION_COMBINATIONS` environment variable
- Higher values allow more exhaustive optimization but require more compute time
- Example: Set to 10,000 for complex strategies with multiple parameters

## 🔌 API Documentation

API documentation is available at:

- **API Gateway**: http://localhost:4001/docs
- **Compute Service**: http://localhost:4002/docs
- **Parser Service**: http://localhost:4003/docs

## ⚙️ Configuration

### Key Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `X10_MAX_OPTIMIZATION_COMBINATIONS` | 2500 | Maximum parameter combinations for optimization |
| `API_GATEWAY_PORT` | 4001 | API Gateway service port |
| `COMPUTE_PORT` | 4002 | Compute service port |
| `DATABASE_URL` | postgresql://user:password@db:5432/trading_data | Database connection string |

### Optimization Performance Tuning

The optimization engine supports configurable limits for parameter combinations:

```bash
# Conservative setting (faster, less exhaustive)
X10_MAX_OPTIMIZATION_COMBINATIONS=1000

# Balanced setting (recommended for most strategies)
X10_MAX_OPTIMIZATION_COMBINATIONS=5000

# Intensive setting (slower, more thorough)
X10_MAX_OPTIMIZATION_COMBINATIONS=25000
```

**Resource Usage Guidelines:**
- 1K combinations: ~10-30 seconds
- 5K combinations: ~1-3 minutes  
- 25K combinations: ~5-15 minutes

## 🗄️ Database Schema

The system uses TimescaleDB with the following main tables:

- `candles`: OHLCV price data with time-series optimization
- `trades`: Executed trade records
- `strategies`: Strategy definitions and parameters
- `backtests`: Backtest run metadata and results

## 🚀 Deployment

### Production Deployment

```bash
# Set production environment variables
cp .env.example .env.prod

# Start production services
make prod-up
```

### Docker Images

Build individual service images:

```bash
# Build all images
docker-compose -f docker-compose.prod.yml build

# Build specific service
docker-compose -f docker-compose.prod.yml build compute
```

### Code Style

- **Python**: Use `ruff` for formatting and linting
- **TypeScript**: Use ESLint configuration
- **Rust**: Use `cargo fmt` and `cargo clippy`

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

**⚠️ Disclaimer**: This software is for educational and research purposes. Always test strategies thoroughly before using real capital. Trading involves risk of loss.
