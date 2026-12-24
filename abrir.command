#!/bin/bash
# Abre o Sistema de Marketing Imobiliário com a assinatura ligada. Feche esta janela para parar.
cd "$(dirname "$0")"
(sleep 1; open http://127.0.0.1:5191) &
exec node servidor.mjs
