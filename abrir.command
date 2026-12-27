#!/bin/bash
# Abre o Estúdio de Marketing no navegador, com o link de entrada desta conta do computador. Feche esta janela para parar.
cd "$(dirname "$0")"
MKT_ABRE=1 exec node servidor.mjs
