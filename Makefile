SHELL := /usr/bin/env bash
ROOT := $(abspath $(dir $(lastword $(MAKEFILE_LIST))))
PI ?= pi
VENDOR := $(ROOT)/.pi/vendor/pi-code-harness
PI_ARGS ?=

.PHONY: init pi

init:
	@set -euo pipefail; \
	export PATH="$$HOME/.local/bin:$$PATH"; \
	if command -v "$(PI)" >/dev/null 2>&1; then \
		echo "Pi encontrado ($$("$(PI)" --version 2>/dev/null || true)) — atualizando..."; \
		"$(PI)" update --self || echo "Aviso: não foi possível atualizar o Pi; seguindo com a versão atual."; \
	else \
		echo "Pi não encontrado — instalando via https://pi.dev/install.sh ..."; \
		curl -fsSL https://pi.dev/install.sh | sh; \
		export PATH="$$HOME/.local/bin:$$PATH"; \
	fi; \
	created_env=0; \
	if [ ! -f "$(ROOT)/.env" ]; then \
		if [ -f "$(ROOT)/.env.example" ]; then \
			cp "$(ROOT)/.env.example" "$(ROOT)/.env"; \
			created_env=1; \
		else \
			echo "Aviso: .env.example não encontrado; crie o .env manualmente."; \
		fi; \
	else \
		echo ".env já existe — mantido."; \
	fi; \
	echo "Instalando dependências do harness local (.pi/vendor/pi-code-harness)..."; \
	(cd "$(VENDOR)" && npm install --omit=dev --omit=peer --no-audit --no-fund); \
	echo "Instalando plugins da lib do Pi no projeto (.pi/settings.json)..."; \
	"$(PI)" install npm:pi-web-access -l --approve; \
	echo "Pronto. Rode 'make pi' (ou ./pi) para abrir o Pi com o contexto local."; \
	if [ "$$created_env" = "1" ]; then \
		echo "Lembrete: criei o .env a partir do .env.example — edite-o e preencha BOSON_AI_URL, BOSON_AI_KEY e CHROME_BIN antes de gerar vídeos."; \
	fi

pi:
	@exec "$(ROOT)/pi" $(PI_ARGS)
