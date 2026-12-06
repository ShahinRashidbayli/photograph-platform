.PHONY: dev api web test migrate seed clean stop e2e-stack e2e-stack-down

# Build with the JDK pinned in .java-version, not whatever JAVA_HOME the shell
# happens to export — the enforcer rejects anything else. Falls back to the
# shell's JAVA_HOME where java_home is missing (non-macOS) or finds no match.
JAVA_VERSION := $(shell cat .java-version)
export JAVA_HOME := $(or $(shell /usr/libexec/java_home -v $(JAVA_VERSION) 2>/dev/null),$(JAVA_HOME))

# Start infra (postgres + redis + object storage + mail catcher) in background.
# minio-init is a one-shot that creates the media bucket, so image upload
# works on a fresh checkout instead of failing on placeholder R2 credentials.
infra:
	docker compose -f infra/docker-compose.yml up -d postgres redis minio mailpit
	docker compose -f infra/docker-compose.yml up minio-init
	@echo "Waiting for postgres..." && sleep 3
	@echo "PostgreSQL: localhost:5433 | Redis: localhost:6379"
	@echo "MinIO: localhost:9000 (console :9001) | Mailpit: http://localhost:8025"

# Kill anything on port 8080, then start the Spring Boot API
api:
	@lsof -ti:8080 | xargs kill -9 2>/dev/null || true
	@sleep 1
	cd apps/api && export $$(grep -v '^#' ../../infra/.env | xargs) && /opt/homebrew/bin/mvn spring-boot:run

# Start Next.js dev server
web:
	cd apps/web && npm run dev

# Start everything: infra + api (in background) + web (foreground)
dev: infra
	@lsof -ti:8080 | xargs kill -9 2>/dev/null || true
	@sleep 1
	@cd apps/api && export $$(grep -v '^#' ../../infra/.env | xargs) && /opt/homebrew/bin/mvn spring-boot:run &
	@echo "API starting in background — waiting 15s before frontend..."
	@sleep 15
	cd apps/web && npm run dev

test:
	cd apps/api && export $$(grep -v '^#' infra/.env 2>/dev/null | xargs) || true && /opt/homebrew/bin/mvn test
	cd apps/web && npm test -- --passWithNoTests

migrate:
	cd apps/api && export $$(grep -v '^#' ../../infra/.env | xargs) && \
		/opt/homebrew/bin/mvn flyway:migrate -Dflyway.url=$${FLYWAY_URL} -Dflyway.user=$${FLYWAY_USER} -Dflyway.password=$${FLYWAY_PASSWORD:-$${DB_PASSWORD}}

# Fill the local database with demo data — two years of bookings, leads,
# galleries with photos, portfolio, contracts, invoices and payments, a team
# and studio resources — so every screen can be checked against something
# other than an empty table. Then put the photos those rows point at into
# MinIO (scripts/seed-demo-media.sh; needs a JDK and a WebP decoder —
# `sips` on macOS, `dwebp` or ImageMagick on Linux).
#
# Targets the `shahinrashidbayli` tenant by default:
#     make seed
#     make seed SUBDOMAIN=my-studio
#
# Development only; the script refuses to run against anything that does not
# look like the local Docker database.
SUBDOMAIN ?= shahinrashidbayli
seed:
	@docker compose -f infra/docker-compose.yml exec -T -e PGPASSWORD=postgres postgres \
		psql -U postgres -d centralidp -v subdomain=$(SUBDOMAIN) < scripts/seed-demo.sql
	@./scripts/seed-demo-media.sh $(SUBDOMAIN)

# Switch a tenant's plan locally, without Stripe.
#
# Self-service upgrades go through Stripe Checkout and are hidden until the six
# STRIPE_PRICE_* ids are configured — deliberately, since a plan is something a
# customer pays for. That leaves no way to *test* a paid tier on a machine with
# no Stripe account, which is what this is for.
#
#     make plan PLAN=STUDIO
#     make plan PLAN=PRO SUBDOMAIN=my-studio
#
# Development only: it grants a tier for free, so it must never be run anywhere
# a real customer's subscription is the source of truth.
PLAN ?= STUDIO
plan:
	@docker compose -f infra/docker-compose.yml exec -T -e PGPASSWORD=postgres postgres \
		psql -U postgres -d centralidp -v ON_ERROR_STOP=1 \
		-c "UPDATE tenants SET plan='$(PLAN)' WHERE subdomain='$(SUBDOMAIN)';" \
		-c "SELECT subdomain, plan FROM tenants WHERE subdomain='$(SUBDOMAIN)';"

# Disposable stack for the Playwright tests, on its own ports (web 3001,
# API 8081) so it never touches the dev server. See scripts/e2e-stack.sh.
e2e-stack:
	./scripts/e2e-stack.sh up

e2e-stack-down:
	./scripts/e2e-stack.sh down

stop:
	@lsof -ti:8080 | xargs kill -9 2>/dev/null || true
	@lsof -ti:3000 | xargs kill -9 2>/dev/null || true
	@echo "Stopped API (8080) and web (3000)"

clean:
	docker compose -f infra/docker-compose.yml down -v
	cd apps/api && /opt/homebrew/bin/mvn clean
	cd apps/web && rm -rf .next
