# HomeLab Gateway (Nginx)

Gateway central com:
- Porta 80 aberta e redirecionando para 443
- Porta 443 com HTTPS (certificado autoassinado)
- `default.conf` e `apps/*.conf` espelhados no volume para edição local

## Estrutura

- `docker-compose.yml`
- `nginx/conf.d/default.conf`
- `nginx/conf.d/apps/*.conf`
- `nginx/scripts/entrypoint.sh`
- `nginx/certs/` (certificados gerados automaticamente)
- `nginx/logs/` (logs do Nginx espelhados no host)

## Subir

```bash
cd /home/rafl/projetos/home_lab/gateway
cp .env.example .env
# opcional: ajustar CN/SAN no .env
docker compose up -d --build
```

## Comportamento

- Primeira subida: gera `nginx/certs/homelab.crt` e `nginx/certs/homelab.key`
- Acesso `http://host` redireciona para `https://host`

## Como proxy de aplicações

Crie um arquivo em `nginx/conf.d/apps/` contendo `location` com `proxy_pass`.
Exemplo:

```nginx
location /portainer/ {
  proxy_pass http://portainer:9000/;
  proxy_http_version 1.1;
  proxy_set_header Host $host;
  proxy_set_header X-Real-IP $remote_addr;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  proxy_set_header X-Forwarded-Proto $scheme;
}
```

Já deixei um arquivo pronto para o dashboard:
- `nginx/conf.d/apps/home_dash.conf`

Depois aplique:

```bash
docker compose restart gateway
```

## Logs no host

Sem entrar no container, você pode acompanhar:

- `nginx/logs/access.log`
- `nginx/logs/error.log`

## Rede docker compartilhada

O gateway cria a rede `homelab-gateway`.
Para outras aplicações serem acessíveis por nome de serviço, conecte esses stacks na mesma rede.
