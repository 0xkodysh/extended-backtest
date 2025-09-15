# Development stage
FROM rust:1.82 as development

WORKDIR /app

# Copy dependency manifests
COPY Cargo.toml ./

# Copy source code
COPY src ./src

# Build in debug mode for development
RUN cargo build

# Install runtime dependencies
RUN apt-get update && \
    apt-get install -y \
        ca-certificates \
        libssl3 \
        wget \
    && rm -rf /var/lib/apt/lists/*

# Create non-root user
RUN useradd -r -s /bin/false -m -d /app compute
RUN chown -R compute:compute /app

# Health check using wget
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:4002/api/v1/health || exit 1

USER compute

# Expose port (will use COMPUTE_PORT from env)
EXPOSE ${COMPUTE_PORT:-4002}

# Run the debug binary
CMD ["/app/target/debug/compute-service"]

# Build stage
FROM rust:1.82 as builder

WORKDIR /app

# Copy dependency manifests
COPY Cargo.toml ./

# Copy source code
COPY src ./src

# Build the application in release mode
RUN cargo build --release

# Production stage
FROM debian:bookworm-slim as production

# Install runtime dependencies
RUN apt-get update && \
    apt-get install -y \
        ca-certificates \
        libssl3 \
        wget \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy the binary from builder stage
COPY --from=builder /app/target/release/compute-service /usr/local/bin/compute-service

# Expose port (will use COMPUTE_PORT from env)
EXPOSE ${COMPUTE_PORT:-4002}

# Create non-root user
RUN useradd -r -s /bin/false -m -d /app compute
RUN chown -R compute:compute /app

# Health check using wget
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:4002/api/v1/health || exit 1

USER compute

# Start the service
CMD ["/usr/local/bin/compute-service"]