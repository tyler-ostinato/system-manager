default:
    @just --list

up:
    docker compose up -d
    @echo "system-manager is running on port $(grep -m1 '^\s*- PORT=' docker-compose.yml | cut -d= -f2)"

restart:
    docker compose up -d --build
    @echo "system-manager is running on port $(grep -m1 '^\s*- PORT=' docker-compose.yml | cut -d= -f2)"
