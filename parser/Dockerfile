# Development stage
FROM python:3.11-slim as development

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# Copy source code first
COPY src/ ./src/

# Copy requirements and install Python dependencies
COPY pyproject.toml ./
RUN pip install --no-cache-dir -e .[dev]

# Create non-root user
RUN useradd -m -u 1000 parser && chown -R parser:parser /app

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:4003/health')" || exit 1

USER parser

# Expose port
EXPOSE 4003

# Run the application with reload
CMD ["python", "-m", "uvicorn", "src.main:app", "--host", "0.0.0.0", "--port", "4003", "--reload"]

# Production stage  
FROM python:3.11-slim as production

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# Copy source code first
COPY src/ ./src/

# Copy requirements and install Python dependencies
COPY pyproject.toml ./
RUN pip install --no-cache-dir -e .[dev]

# Create non-root user
RUN useradd -m -u 1000 parser && chown -R parser:parser /app

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:4003/health')" || exit 1

USER parser

# Expose port
EXPOSE 4003

# Run the application
CMD ["python", "-m", "src.main"]