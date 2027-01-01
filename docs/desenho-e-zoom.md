# Desenho e zoom

Tudo é desenhado em Canvas 2D. `drawBoard` pinta o fundo e chama `drawItem` só para o que aparece na tela e tem tamanho visível.

## Zoom

Os limites existem só por causa da precisão dos números (`src/core/board.ts`):

- **Afastar:** até `1e-12`.
- **Aproximar:** até `1e15` dividido pela distância ao centro do quadro. Perto do centro dá para chegar mais fundo.

Itens novos usam `Board.unit`: entre 50% e 200% têm o tamanho normal; fora disso são criados em escala, e o fator fica salvo em `k`.

## Zoom extremo

O canvas do navegador perde precisão com coordenadas enormes. Por isso:

- As coordenadas são convertidas para pixels da tela antes de desenhar, em vez de usar a transformação do canvas.
- Quando um item passa de 100.000 px (`DEEP`, em `pieces.ts`), `deep.ts` calcula só o trecho que cruza a tela.
- Letras gigantescas deixam de ser desenhadas.

## Imagens

`src/draw/images.ts`:

1. Ao abrir, gera versões reduzidas de até 1024 px.
2. Durante o movimento usa a menor versão que basta.
3. Só abre o tamanho original quando a imagem ocupa mais de 1024 px e o movimento parou há 200 ms. Por isso ela pode levar um instante para ficar nítida.
4. Mantém até 64 milhões de pixels de originais na memória, descartando os usados há mais tempo.

SVGs são desenhados direto, sem versões reduzidas.

## Sombra dos post-its

A sombra é desenhada uma vez e reaproveitada em nove pedaços (`shadow.ts`), em vez de recalculada a cada quadro.

## Exportar PNG

`src/actions/export.ts` desenha num canvas separado, em 2x, limitado a cerca de 8000 px no maior lado, com as imagens originais quando preciso e sem pontos nem grade.
