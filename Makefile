SHELL := /bin/bash
.SHELLFLAGS := -eu -o pipefail -c

ROOT := $(abspath $(dir $(lastword $(MAKEFILE_LIST))))
CANDIDATE_FILE := $(HOME)/.local/share/ju-jail/playground-candidate
DEPLOY_DIR ?= $(shell cat "$(CANDIDATE_FILE)" 2>/dev/null)
SERVICE ?= ju-jail-playground-https.service

SYNC_FILES := package.json package-lock.json server.mjs next.config.mjs tsconfig.json README.md drizzle.config.ts

.PHONY: help typecheck build lint deadcode quality hooks sync install-deps deploy-build restart status deploy

help:
	@echo "Targets:"
	@echo "  make typecheck     - tsc no repo local"
	@echo "  make build         - next build no repo local"
	@echo "  make lint          - eslint com --max-warnings=0"
	@echo "  make deadcode      - knip (código/dependências não utilizados)"
	@echo "  make quality       - lint + typecheck + deadcode"
	@echo "  make hooks         - ativa o pre-push local (quality gates)"
	@echo "  make sync          - rsync src/ + arquivos raiz -> DEPLOY_DIR"
	@echo "  make install-deps  - npm ci no DEPLOY_DIR"
	@echo "  make deploy-build  - copia .next local (ou build no DEPLOY_DIR se não houver)"
	@echo "  make restart       - systemctl --user restart $(SERVICE)"
	@echo "  make status        - systemctl --user status $(SERVICE)"
	@echo "  make deploy        - typecheck + build + sync + install-deps + deploy-build + restart"
	@echo ""
	@echo "DEPLOY_DIR=$(DEPLOY_DIR)"

_check-deploy-dir:
	@test -n "$(DEPLOY_DIR)" || { echo "DEPLOY_DIR vazio. Defina ou preencha $(CANDIDATE_FILE)"; exit 1; }
	@test -d "$(DEPLOY_DIR)" || { echo "DEPLOY_DIR inexistente: $(DEPLOY_DIR)"; exit 1; }

typecheck:
	cd "$(ROOT)" && npm run typecheck

build:
	cd "$(ROOT)" && npm run build

lint:
	cd "$(ROOT)" && npm run lint

deadcode:
	cd "$(ROOT)" && npm run deadcode

quality: lint typecheck deadcode

hooks:
	git config core.hooksPath .githooks

sync: _check-deploy-dir
	rsync -a --delete "$(ROOT)/src/" "$(DEPLOY_DIR)/src/"
	@if [ -d "$(ROOT)/public" ]; then rsync -a --delete "$(ROOT)/public/" "$(DEPLOY_DIR)/public/"; fi
	@if [ -d "$(ROOT)/docs" ]; then rsync -a --delete "$(ROOT)/docs/" "$(DEPLOY_DIR)/docs/"; fi
	@if [ -d "$(ROOT)/db" ]; then rsync -a --delete "$(ROOT)/db/" "$(DEPLOY_DIR)/db/"; fi
	@for f in $(SYNC_FILES); do \
		if [ -f "$(ROOT)/$$f" ]; then cp -a "$(ROOT)/$$f" "$(DEPLOY_DIR)/$$f"; fi; \
	done
	@echo "synced -> $(DEPLOY_DIR)"

install-deps: _check-deploy-dir
	@# @ju-jail2/sdk comes from the npm registry (^0.6.0 in package.json).
	cd "$(DEPLOY_DIR)" && env -u NODE_ENV npm install --include=dev --no-save

deploy-build: _check-deploy-dir
	@# Prefer a local production build when present; otherwise build in DEPLOY_DIR.
	@if [ -d "$(ROOT)/.next" ]; then \
		rsync -a --delete "$(ROOT)/.next/" "$(DEPLOY_DIR)/.next/"; \
		echo "copied .next from $(ROOT)"; \
	else \
		cd "$(DEPLOY_DIR)" && env -u NODE_ENV npm run build; \
	fi

restart:
	export XDG_RUNTIME_DIR="$${XDG_RUNTIME_DIR:-/run/user/$$(id -u)}"; \
	systemctl --user restart "$(SERVICE)"

status:
	export XDG_RUNTIME_DIR="$${XDG_RUNTIME_DIR:-/run/user/$$(id -u)}"; \
	systemctl --user --no-pager status "$(SERVICE)"

deploy: quality build sync install-deps deploy-build restart status
	@echo "deploy ok -> $(DEPLOY_DIR)"
