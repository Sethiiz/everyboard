# Canvas e gestos

## Caminho de um clique

1. `pointer.ts` recebe o evento e escolhe o gesto pela ferramenta e pelo botão.
2. O gesto implementa `move`, `up`, `cancel` e, se reagir a teclas no meio do arraste, `mods`.
3. `Stage` (`stage.ts`) converte tela em quadro e agenda o redesenho, no máximo um por quadro de animação.

| Arquivo em `gestures/` | Gesto |
| --- | --- |
| `select.ts` | Decide entre canto, bolinha, item ou seleção por área |
| `move.ts` | Mover, duplicar com `Ctrl` e selecionar por área |
| `size.ts` | Redimensionar pelo canto e escalar com `Alt` |
| `lines.ts` | Criar, curvar e mover pontas de setas |
| `shape.ts` | Desenhar formas |
| `ink.ts`, `lag.ts` | Caneta, marca-texto, borracha e suavização |
| `pan.ts` | Mover o quadro |

O teclado fica em `keyboard.ts`; colar e soltar arquivos, em `transfer.ts`. A lista que o usuário vê é separada, em `src/ui/shortcuts.ts`: **ao mudar um atalho, atualize os dois e o [guia de uso](uso.md)**.

## Encaixe

Ao mover, as bordas e o centro da seleção grudam nos dos outros blocos visíveis a até 6 px de tela (`align.ts`), considerando no máximo 200 blocos.

## Setas

- Uma seta presa guarda o `id` dos blocos em `from` e `to`. `linkLine` (`src/geometry/links.ts`) recalcula as pontas na borda de cada forma.
- A curva é uma Bézier quadrática. `bend` é relativo à reta entre as pontas, por isso a curva gira e acompanha os blocos.
- As bolinhas (`dots.ts`) somem quando o item está pequeno demais na tela. Texto solto não tem bolinhas.
- Criar uma forma ligada (`src/actions/links.ts`) procura o primeiro espaço livre daquele lado.

## Suavização da caneta

`lag.ts` passa o cursor por dois filtros em sequência, e a tinta segue o resultado. Ele se baseia em tempo, não em número de eventos, então o traço sai igual em mouses de taxas diferentes.

- 0% desliga o filtro e usa a suavização leve padrão.
- O atraso cresce com `nível^1,5`, até uma constante de 220 ms por filtro.
- Com o cursor parado, a tinta alcança; ao soltar, o traço se completa.
