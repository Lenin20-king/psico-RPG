.DEFAULT_GOAL := help

SHELL := /bin/sh
COMPOSE := docker compose
ALL_PROFILES := --profile app
VALID_SERVICES := postgres ms-api mfe-web
VALID_PROFILES := app db api web

API_PORT ?= 8090
WEB_PORT ?= 3005
DB_EXTERNAL_PORT ?= 5433

.PHONY: help init up down start stop restart build status logs stats urls credentials validate doctor services profiles metadata reset-db

help: ## Mostrar comandos disponibles
	@echo "DevLab — Routine & Therapy RPG (MS NestJS + Postgres + MFE JS PWA):"
	@echo ""
	@awk 'BEGIN {FS = ":.*## "} /^[a-zA-Z0-9_-]+:.*## / {printf "  %-18s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

init: ## Preparar .env y mostrar URLs, credenciales privadas y comandos
	@if [ ! -f .env ] && [ -f .env.example ]; then cp .env.example .env; echo "[OK] .env creado"; fi
	@echo "========================================================================"
	@echo "  Routine & Therapy RPG — MS NestJS + PostgreSQL + MFE JS (PWA)"
	@echo "========================================================================"
	@$(MAKE) --no-print-directory urls
	@echo ""
	@$(MAKE) --no-print-directory credentials
	@echo ""
	@echo "Comandos:"
	@echo "  make up       Construir y levantar Postgres + MS NestJS + MFE Web"
	@echo "  make down     Detener contenedores (conserva volúmenes de BD y uploads)"
	@echo "  make logs     Ver logs en vivo"
	@echo "========================================================================"

up: ## Construir e iniciar toda la app en Docker (Postgres + MS + MFE)
	@test -f .env || cp .env.example .env
	$(COMPOSE) $(ALL_PROFILES) up -d --build
	@echo ""
	@$(MAKE) --no-print-directory urls

down: ## Detener y eliminar contenedores conservando volúmenes de datos
	$(COMPOSE) $(ALL_PROFILES) down

start: ## Iniciar contenedores existentes
	$(COMPOSE) $(ALL_PROFILES) start

stop: ## Detener contenedores activos
	$(COMPOSE) $(ALL_PROFILES) stop

restart: ## Reiniciar contenedores activos
	$(COMPOSE) $(ALL_PROFILES) restart

build: ## Construir imágenes Docker del MS y del MFE
	$(COMPOSE) $(ALL_PROFILES) build

status: ## Ver estado y healthchecks de los contenedores
	$(COMPOSE) $(ALL_PROFILES) ps -a

logs: ## Ver logs en vivo de los servicios
	$(COMPOSE) $(ALL_PROFILES) logs --tail=100 -f

stats: ## Ver consumo de RAM y CPU en Docker
	docker stats --no-stream routine-rpg-postgres routine-rpg-ms routine-rpg-mfe

urls: ## Mostrar direcciones locales (App MFE, RemoteEntry, Swagger y Postgres)
	@echo "URLs disponibles (solo 127.0.0.1):"
	@echo "  MFE Web (PWA) : http://127.0.0.1:$(WEB_PORT)"
	@echo "  MFE Remote    : http://127.0.0.1:$(WEB_PORT)/remoteEntry.js"
	@echo "  MS API Base   : http://127.0.0.1:$(API_PORT)/api/v1"
	@echo "  Swagger UI    : http://127.0.0.1:$(API_PORT)/swagger"
	@echo "  PostgreSQL 16 : 127.0.0.1:$(DB_EXTERNAL_PORT) (DB: routine_rpg_db)"

credentials: ## Mostrar usuarios privados configurados en .env (solo 2 cuentas)
	@echo "Acceso privado (solo 2 usuarios — sin registro público):"
	@echo "  - Paciente   : dev-lab   / DevLab2026!  (ver .env: PATIENT_USER / PATIENT_PASS)"
	@echo "  - Psicóloga  : psicologa / Psico2026!   (ver .env: PSYCHOLOGIST_USER / PSYCHOLOGIST_PASS)"

validate: ## Validar Docker Compose sin imprimir secretos
	$(COMPOSE) $(ALL_PROFILES) config -q
	@echo "Docker Compose válido."

doctor: ## Validar Docker, Compose y archivos requeridos
	@docker version --format 'Client: {{.Client.Version}} | Server: {{.Server.Version}}'
	@docker compose version
	@test -f .env && echo "[OK] .env presente" || echo "[FALTA] .env"
	@test -f docker-compose.yml && echo "[OK] docker-compose.yml presente" || echo "[FALTA] docker-compose.yml"

services: ## Mostrar servicios disponibles
	@for s in $(VALID_SERVICES); do echo "  - $$s"; done

profiles: ## Mostrar perfiles disponibles
	@for p in $(VALID_PROFILES); do echo "  - $$p"; done

reset-db: ## Reiniciar datos de prueba desde cero (conservando los usuarios privados de .env)
	docker exec routine-rpg-postgres psql -U routine_user -d routine_rpg_db -c "TRUNCATE TABLE activity_completions, activities, battle_logs, companion_gear, companions, therapy_sessions, session_topics, psychologist_questions, notes, push_subscriptions RESTART IDENTITY CASCADE; UPDATE users SET onboarding_completed = false WHERE role = 'PATIENT';"
	@echo "[OK] Base de datos de pruebas reiniciada desde cero."

metadata: ## Emitir metadatos JSON no sensibles para Orbi
	@printf '{"project":"devlab-routine-rpg","composeFile":"docker-compose.yml","services":["postgres","ms-api","mfe-web"],"profiles":["app","db","api","web"],"networks":["routine_rpg_net"],"ports":{"postgres":%s,"ms_api":%s,"mfe_web":%s},"urls":{"web":"http://127.0.0.1:%s","remoteEntry":"http://127.0.0.1:%s/remoteEntry.js","api":"http://127.0.0.1:%s/api/v1","swagger":"http://127.0.0.1:%s/swagger"}}\n' "$(DB_EXTERNAL_PORT)" "$(API_PORT)" "$(WEB_PORT)" "$(WEB_PORT)" "$(WEB_PORT)" "$(API_PORT)" "$(API_PORT)"
