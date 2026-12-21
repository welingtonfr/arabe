#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

read -r new_token
new_token="$(printf %s "$new_token" | tr -d '\r\n ')"

if [ -z "$new_token" ]; then
  echo "erro: nenhum token recebido na entrada" >&2
  exit 1
fi

umask 077
{
  grep -v '^DISCORD_TOKEN=' .env
  echo "DISCORD_TOKEN=${new_token}"
} > .env.new
mv .env.new .env

echo "token atualizado (${#new_token} caracteres)"
