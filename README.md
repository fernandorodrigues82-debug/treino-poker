# Treino de poker

App web para estudar probabilidades de Texas Hold'em. Sem instalação: https://fernandorodrigues82-debug.github.io/treino-poker/

## O que faz

- **Calcular:** escolha suas cartas e as da mesa para ver a chance de ganhar, os outs, a probabilidade de cada mão final e se vale pagar a aposta. De 1 a 8 adversários, com faixas de mãos ajustáveis.
- **Câmera:** aponte para a mesa e o app preenche as cartas. Mesa na parte de cima do quadro, suas cartas na de baixo. Uma carta só é aceita depois de vista em vários quadros, e qualquer uma pode ser corrigida com um toque. As imagens não saem do aparelho.
- **Treinar:** estime sua chance e decida entre pagar e desistir antes de ver a resposta. O progresso fica salvo no navegador.

## Como calcula

- Contra um adversário, a partir do flop: enumeração exata.
- Nos outros casos: simulação de Monte Carlo, com a margem de erro na tela.
- Um out é uma carta que melhora a sua mão mais do que melhora a mesa.

## Testes

    node teste.js

## Câmera

- `visao.js`: acha as cartas no quadro, corrige a perspectiva e lê valor e naipe nos cantos com uma rede pequena, sem bibliotecas.
- `modelo.js`: pesos da rede.
- `teste-camera.html`: mostra cartas sorteadas no monitor para testar a leitura do celular e anotar os erros.
- `treino/`: scripts que geram as cartas de treino, treinam a rede e medem o acerto. As imagens vêm de pacotes do npm (não incluídos aqui).

A câmera exige HTTPS ou `localhost`. As cartas precisam estar separadas, inteiras no quadro e sobre um fundo mais escuro que elas. Cartas sobrepostas ainda não são lidas.

Em 160 cenas simuladas, com 13 baralhos fora do treino: 93% das cartas lidas em condições normais, 78% nas difíceis, nenhuma lida errada. Ainda não foi medido com fotos reais.

## Uso

Para estudo e jogos em que todos concordem. Consultar o app durante partidas a dinheiro é trapaça.
