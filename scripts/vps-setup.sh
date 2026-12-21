#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

if [ -f .env ]; then
  echo "erro: $(pwd)/.env já existe; apague-o antes de rodar de novo" >&2
  exit 1
fi

discord_token="$(grep -m1 '^DISCORD_TOKEN=' /root/projects/arabe_bot/.env | cut -d= -f2- | tr -d '\r"')"

read -rp "ID do servidor do Discord [740237720781193226]: " guild_id
read -rp "ID do canal da staff [740253788924936264]: " staff_channel_id
read -rp "ID do cargo de boost de XP (Enter para deixar vazio): " xp_boost_role_id
guild_id="${guild_id:-740237720781193226}"
staff_channel_id="${staff_channel_id:-740253788924936264}"

if [ -z "$discord_token" ]; then
  echo "erro: DISCORD_TOKEN não encontrado no .env do bot antigo" >&2
  exit 1
fi

database_password="$(openssl rand -hex 24)"

docker exec -i postgres sh -c 'psql -v ON_ERROR_STOP=1 -q -U "${POSTGRES_USER:-postgres}" -d postgres' <<SQL
create role fehgurinhas login password '${database_password}';
create database fehgurinhas owner fehgurinhas;
SQL

umask 077
{
  echo "DISCORD_TOKEN=${discord_token}"
  echo "DATABASE_URL=postgres://fehgurinhas:${database_password}@postgres:5432/fehgurinhas"
  echo "GUILD_ID=${guild_id}"
  echo "STAFF_CHANNEL_ID=${staff_channel_id}"
  if [ -n "$xp_boost_role_id" ]; then echo "XP_BOOST_ROLE_ID=${xp_boost_role_id}"; fi
} > .env

echo "banco fehgurinhas e .env criados"
