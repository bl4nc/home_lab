# ========================
# ⚙️ Configuração
# ========================

CONTAINER=homelab-gateway
APP_DIR=nginx/conf.d/apps

# ========================
# 🚀 Docker Compose
# ========================

up:
	docker compose up -d

down:
	docker compose down

restart:
	docker compose down && docker compose up -d

build:
	docker compose up -d --build

logs:
	docker compose logs -f

ps:
	docker ps

# ========================
# 🔄 Nginx (sem downtime)
# ========================

reload:
	docker exec $(CONTAINER) nginx -s reload

test:
	docker exec $(CONTAINER) nginx -t

# ========================
# 📦 Criar novo app
# ========================

app:
	@if [ -z "$(name)" ] || [ -z "$(port)" ]; then \
		echo "Uso: make app name=nome port=porta"; \
		exit 1; \
	fi

	@FILE=$(APP_DIR)/$(name).conf; \
	if [ -f $$FILE ]; then \
		echo "❌ App $(name) já existe!"; \
		exit 1; \
	fi; \
	echo "🔧 Criando $$FILE"; \
	echo "location /$(name)/ {" > $$FILE; \
	echo "    proxy_pass http://$(name):$(port)/;" >> $$FILE; \
	echo "    proxy_set_header Host \$$host;" >> $$FILE; \
	echo "    proxy_set_header X-Real-IP \$$remote_addr;" >> $$FILE; \
	echo "    proxy_set_header X-Forwarded-For \$$proxy_add_x_forwarded_for;" >> $$FILE; \
	echo "    proxy_set_header X-Forwarded-Proto \$$scheme;" >> $$FILE; \
	echo "}" >> $$FILE; \
	echo "✅ App $(name) criado!"

# ========================
# 🧹 Utilidades
# ========================

clean:
	docker system prune -f

exec:
	docker exec -it $(CONTAINER) sh

# ========================
# 💡 Ajuda
# ========================

help:
	@echo ""
	@echo "🚀 Comandos disponíveis:"
	@echo ""
	@echo "make up            - Subir containers"
	@echo "make down          - Parar containers"
	@echo "make restart       - Reiniciar tudo"
	@echo "make build         - Build + up"
	@echo "make logs          - Ver logs"
	@echo ""
	@echo "make reload        - Reload nginx (sem downtime)"
	@echo "make test          - Testar config nginx"
	@echo ""
	@echo "make app name=x port=y  - Criar novo app"
	@echo ""
	@echo "make exec          - Entrar no container"
	@echo "make clean         - Limpar docker"
	@echo ""