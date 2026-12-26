# Treino de poker

App web para estudar probabilidades de Texas Hold'em. Um único arquivo, sem instalação: abra o `index.html` no navegador.

## O que faz

- **Calcular:** escolha suas cartas e as da mesa para ver a chance de ganhar, os outs, a probabilidade de cada mão final e se vale pagar a aposta. De 1 a 8 adversários, com faixas de mãos ajustáveis.
- **Treinar:** estime sua chance e decida entre pagar e desistir antes de ver a resposta. O progresso fica salvo no navegador.

## Como calcula

- Contra um adversário, a partir do flop: enumeração exata.
- Nos outros casos: simulação de Monte Carlo, com a margem de erro na tela.
- Um out é uma carta que melhora a sua mão mais do que melhora a mesa.

## Testes

    node teste.js

## Próximo passo

Reconhecer as cartas pela câmera, com correção manual. A câmera exige que a página seja servida por HTTPS (ou `localhost`).

## Uso

Para estudo e jogos em que todos concordem. Consultar o app durante partidas a dinheiro é trapaça.
