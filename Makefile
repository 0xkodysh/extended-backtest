# X10 Backtest System - Docker Management

.DEFAULT_GOAL := help

help: ## Show available commands
	@echo "Available commands:"
	@echo ""
	@echo "Development:"
	@echo "  dev-up       - Start development environment"
	@echo "  dev-down     - Stop development environment" 
	@echo "  dev-restart  - Restart development environment"
	@echo "  dev-rebuild  - Rebuild and restart development"
	@echo "  dev-reload   - Reload development (rebuild without cache)"
	@echo ""
	@echo "Production:"
	@echo "  prod-up      - Start production environment"
	@echo "  prod-down    - Stop production environment"
	@echo "  prod-restart - Restart production environment"
	@echo "  prod-rebuild - Rebuild and restart production"
	@echo "  prod-reload  - Reload production (rebuild without cache)"
	@echo ""
	@echo "Utilities:"
	@echo "  status       - Show container status"
	@echo "  logs         - Show logs (follow mode)"
	@echo "  clean        - Clean unused Docker resources"
	@echo "  compute-clippy - Run cargo clippy in compute container"

# Development commands
dev-up: ## Start development environment
	docker-compose -f docker-compose.dev.yml up -d

dev-down: ## Stop development environment
	docker-compose -f docker-compose.dev.yml down

dev-restart: ## Restart development environment
	docker-compose -f docker-compose.dev.yml restart

dev-rebuild: ## Rebuild and restart development
	docker-compose -f docker-compose.dev.yml down
	docker-compose -f docker-compose.dev.yml build
	docker-compose -f docker-compose.dev.yml up -d

dev-reload: ## Reload development (rebuild without cache)
	docker-compose -f docker-compose.dev.yml down
	docker-compose -f docker-compose.dev.yml build --no-cache
	docker-compose -f docker-compose.dev.yml up -d

# Production commands  
prod-up: ## Start production environment
	docker-compose -f docker-compose.prod.yml up -d

prod-down: ## Stop production environment
	docker-compose -f docker-compose.prod.yml down

prod-restart: ## Restart production environment
	docker-compose -f docker-compose.prod.yml restart

prod-rebuild: ## Rebuild and restart production
	docker-compose -f docker-compose.prod.yml down
	docker-compose -f docker-compose.prod.yml build
	docker-compose -f docker-compose.prod.yml up -d

prod-reload: ## Reload production (rebuild without cache)
	docker-compose -f docker-compose.prod.yml down
	docker-compose -f docker-compose.prod.yml build --no-cache
	docker-compose -f docker-compose.prod.yml up -d

# Utility commands
status: ## Show container status
	@echo "Development containers:"
	@docker-compose -f docker-compose.dev.yml ps --format "table {{.Name}}\t{{.Status}}\t{{.Ports}}" 2>/dev/null || echo "Dev environment not running"
	@echo ""
	@echo "Production containers:"
	@docker-compose -f docker-compose.prod.yml ps --format "table {{.Name}}\t{{.Status}}\t{{.Ports}}" 2>/dev/null || echo "Prod environment not running"

logs: ## Show logs (follow mode)
	@if docker-compose -f docker-compose.dev.yml ps -q >/dev/null 2>&1; then \
		echo "Showing development logs:"; \
		docker-compose -f docker-compose.dev.yml logs -f; \
	elif docker-compose -f docker-compose.prod.yml ps -q >/dev/null 2>&1; then \
		echo "Showing production logs:"; \
		docker-compose -f docker-compose.prod.yml logs -f; \
	else \
		echo "No containers running. Use 'make dev-up' or 'make prod-up' first."; \
	fi

clean: ## Clean unused Docker resources
	docker system prune -f
	docker volume prune -f

compute-clippy: ## Run cargo clippy for compute service (dev image)
	docker-compose -f docker-compose.dev.yml run --rm compute bash -lc 'rustup component add clippy >/dev/null 2>&1 || true; cargo clippy --all-targets -- -D warnings'

.PHONY: help dev-up dev-down dev-restart dev-rebuild dev-reload prod-up prod-down prod-restart prod-rebuild prod-reload status logs clean
