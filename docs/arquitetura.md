# Arquitetura

O Everyboard é um app [Tauri 2](https://tauri.app): a interface é React + TypeScript dentro da janela do sistema (WebView2 no Windows, WebKitGTK no Linux), e uma camada fina em Rust cuida do disco e das atualizações.

```
mouse e teclado ─> src/canvas ─> Board (src/core) ─> src/draw ─> <canvas>
                                   │
                                   └─> src/storage ─> comandos Tauri ─> src-tauri ─> vault
```

## Pastas

| Pasta | O que tem |
| --- | --- |
| `src/app` | Tela inicial, miniaturas, abertura dos quadros e aviso de atualização |
| `src/core` | `Board` (estado), tipos, câmera, formato do arquivo e validação |
| `src/canvas` | Mouse, teclado, área de transferência e gestos |
| `src/draw` | Desenho dos itens |
| `src/geometry` | Limites, colisão, curvas e setas presas |
| `src/actions` | Criar, colar, importar imagem e exportar |
| `src/ui` | Barras, menus e painéis |
| `src/themes` | Paletas e preferência de tema |
| `src/storage` | Acesso ao disco (app) ou ao navegador (desenvolvimento) |
| `src-tauri/src` | Comandos do app, vault e atualizador |
| `server` | Servidor de avisos de versão nova |

## Board

`src/core/board.ts` guarda itens, seleção, ferramenta, câmera e histórico. Não há biblioteca de estado: quem precisa se inscreve com `subscribe`, e `emit` avisa todo mundo.

Os itens são imutáveis. Uma mudança cria uma lista nova, o que deixa o desfazer barato (o histórico guarda as listas anteriores) e permite saber se algo mudou comparando referências.

| Método | Uso |
| --- | --- |
| `begin` / `set` / `commit` | Gesto contínuo: várias mudanças, um passo no desfazer |
| `cancel` | Volta ao estado de antes do `begin` |
| `change` | Mudança única, já com os três passos |

`set` também recalcula as setas presas (`relink`).

## Duas telas

Cada quadro usa dois `<canvas>` sobrepostos: um com os itens e outro com seleção, guias, bolinhas e o que está sendo desenhado. Passar o mouse redesenha só o de cima.

## Disco e navegador

`src/storage/types.ts` define a interface. `disk.ts` chama o Rust; `browser.ts` usa `localStorage`, para rodar a interface sem o app.

## Comandos do Rust

| Arquivo | Comandos |
| --- | --- |
| `commands.rs` | `get_vault`, `pick_vault`, `list_boards`, `read_board`, `write_board`, `rename_board`, `trash_board`, `write_asset`, `read_asset`, `export_png`, `clipboard_image` |
| `update.rs` | `check_update`, `download_update`, `install_update` |

A regra de arquivos fica em `vault.rs`, separada do Tauri, com testes em `vault/tests.rs`.
