# HomeLab Dashboard

Painel web para homelab com:
- Frontend: React + TypeScript + Vite
- Backend: NestJS + JWT + Prisma
- Banco: PostgreSQL
- Reverse proxy: Nginx (80/443)
- HTTPS: certificado autoassinado gerado automaticamente

## Funcionalidades implementadas

- Dashboard com métricas do servidor:
  - uptime
  - núcleos de CPU
  - carga da CPU
  - temperatura (quando disponível no host)
  - memória total/usada/livre
  - total de processos e processos em execução
- Login JWT para acesso externo (DNS)
- Bypass de autenticação para acesso local (localhost/IP local)
- Cadastro e listagem de usuários
- Cadastro, listagem e remoção de aplicações do homelab

## Regra de autenticação local x externo

O backend identifica o host da requisição:
- `localhost`, `127.0.0.1`, `::1` e IPs privados: acesso sem login
- DNS externo: login JWT obrigatório

Você pode customizar isso pela variável `LOCAL_HOSTS` no `.env`.

## Estrutura

- `docker-compose.yml`
- `backend/` (NestJS + Postgres)
- `frontend/` (React + Vite)
- `nginx/` (reverse proxy + TLS autoassinado)

## Pré-requisitos

No servidor (Ubuntu/Debian), se necessário:

```bash
sudo apt update
sudo apt install -y ca-certificates curl gnupg
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg
echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo $VERSION_CODENAME) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker $USER
```

Depois disso, faça logout/login no shell.

## Subir o projeto

Dentro de `projetos/home_lab/home_dash`:

```bash
cp .env.example .env
# edite o .env e troque senhas/segredos
docker compose up -d --build
```

Acesso:
- HTTP: `http://SEU_IP`
- HTTPS: `https://SEU_IP` ou `https://SEU_DNS`

Observação: por ser certificado autoassinado, o navegador vai avisar na primeira vez.

## Credenciais iniciais

Se o banco estiver vazio, o backend cria automaticamente o usuário inicial com:
- `INITIAL_ADMIN_USERNAME`
- `INITIAL_ADMIN_PASSWORD`

Defina isso no `.env` antes do primeiro `up`.

## Endpoints principais

- `GET /api/auth/mode`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/auth/users`
- `POST /api/auth/register`
- `GET /api/dashboard/overview`
- `GET /api/applications`
- `POST /api/applications`
- `DELETE /api/applications/:id`

## Notas

- Temperatura pode retornar `N/A` dependendo do hardware/permissões/sensores no host.
- O backend executa `prisma db push` ao iniciar para sincronizar schema no Postgres.
