# Vault e arquivos

O vault é uma pasta comum escolhida por você.

| Caminho | Conteúdo |
| --- | --- |
| `Nome do quadro.lousa` | Um quadro |
| `assets/` | Imagens. O nome vem do conteúdo (SHA-256 encurtado), então a mesma imagem ocupa um arquivo só |
| `.lixeira/` | Quadros excluídos, com a hora no nome. Para recuperar, mova de volta para a pasta do vault |

Excluir um item do quadro **não** apaga a imagem de `assets/`, e nada é limpo automaticamente.

## Formato `.lousa`

JSON com um item por linha, para o diff no Git ficar legível:

```json
{
  "app": "lousa",
  "version": 1,
  "background": "dots",
  "items": [
    {"id":"a1","type":"note","color":"yellow","x":0,"y":0,"w":180,"h":180,"text":"Oi"}
  ]
}
```

- `app` continua `lousa`, o nome antigo do projeto, para abrir os quadros que já existiam.
- `background`: `dots`, `grid` ou `plain`.
- A ordem de `items` é a ordem de desenho: o último fica na frente.

Todo item tem `id` e `color` (`ink`, `red`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`), e pode ter `k`, a escala em que foi criado (ausente = 1).

| `type` | Campos |
| --- | --- |
| `note` | `x y w h text` |
| `text` | `x y w h text fs` (`fs` é o tamanho da letra) |
| `shape` | `x y w h text size kind`, `fill` opcional. `kind`: `rect`, `ellipse`, `diamond` |
| `image` | `x y w h src` (`src` é o nome do arquivo em `assets/`) |
| `stroke` | `pts` (`[x, y, x, y, ...]`), `size`, `marker` opcional |
| `line` | `x1 y1 x2 y2 size`, opcionais `arrow`, `from`, `to` (ids dos blocos) e `bend` |

`bend` é o deslocamento do meio da curva em relação ao meio da reta: `[ao longo, perpendicular]`.

Ao abrir, cada item é validado (`src/core/validate.ts`). Se algo estiver inválido, o app mostra o erro e não altera o arquivo.

## Salvamento

- Salva 600 ms depois da última mudança, ao voltar para a lista e ao fechar.
- Grava num arquivo `.tmp` e depois troca pelo definitivo, para uma queda no meio não deixar o quadro pela metade.
- Se fechar a janela e o salvamento falhar, o app avisa e só fecha sem salvar na segunda tentativa.

## Conflitos

O app guarda a data de modificação do arquivo que abriu. Se ela mudou na hora de salvar (Syncthing, Git, outro PC), a sua versão vai para `Nome (conflito AAAA-MM-DD-HH-MM-SS).lousa`, e a outra fica intacta. Não há junção automática.

## O que fica fora do vault

| O quê | Onde |
| --- | --- |
| Caminho do vault | `vault.txt`, na pasta de configuração do app (`%APPDATA%\br.gerbi.lousa` no Windows, `~/.config/br.gerbi.lousa` no Linux) |
| Preferências | `localStorage` da janela do app |

Chaves do `localStorage`:

| Chave | Conteúdo |
| --- | --- |
| `lousa:theme` | `light` ou `dark` |
| `lousa:tint` | Cor do tema de cada modo |
| `lousa:grid` | Cor dos pontos e da grade em cada modo |
| `lousa:smooth` | Suavização, de 0 a 100 |
| `lousa:help` | Categorias abertas na lista de atalhos |
| `lousa:cam:<quadro>` | Posição e zoom de cada quadro |
| `lousa:b:*`, `lousa:a:*` | Quadros e imagens, só no modo navegador |
