#!/usr/bin/env bash
# Prepara um servidor Ubuntu novo para a MeuZapi: fuso horário, memória extra (swap), Docker e atualizações.
# Uso (uma vez só):  bash ~/meuzapi/vps/scripts/preparar-servidor.sh
set -euo pipefail
export PATH="$PATH:/usr/sbin:/sbin"   # Debian: comandos de administrador ficam em /sbin

echo "==> Fuso horário de Brasília"
sudo timedatectl set-timezone America/Sao_Paulo

echo "==> Memória extra em disco (swap de 2 GB) — essencial em máquinas de 1 GB"
if ! sudo swapon --show | grep -q '/swapfile'; then   # sudo: no Debian o swapon só existe para o admin
  sudo fallocate -l 2G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile >/dev/null
  sudo swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
  echo 'vm.swappiness=20' | sudo tee /etc/sysctl.d/99-meuzapi.conf >/dev/null
  sudo sysctl -q -p /etc/sysctl.d/99-meuzapi.conf
fi

echo "==> Atualizações do sistema"
sudo apt-get update -qq
sudo DEBIAN_FRONTEND=noninteractive apt-get -y -qq upgrade
sudo DEBIAN_FRONTEND=noninteractive apt-get -y -qq install unattended-upgrades git curl openssl

echo "==> Docker"
if ! command -v docker >/dev/null; then
  curl -fsSL https://get.docker.com | sudo sh
fi
sudo usermod -aG docker "$USER"
# Limita o tamanho dos logs do Docker (o disco grátis é pequeno)
sudo mkdir -p /etc/docker
echo '{"log-driver":"json-file","log-opts":{"max-size":"10m","max-file":"3"}}' | sudo tee /etc/docker/daemon.json >/dev/null
sudo systemctl restart docker

echo
free -h | sed -n '1,3p'
echo
echo "Pronto! Agora SAIA (digite exit), entre de novo e siga o próximo passo."
