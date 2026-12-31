# Everyboard

Quadro branco infinito para mouse e teclado. Sem conta e sem nuvem: cada quadro é um arquivo numa pasta sua (o vault).

## Baixar

Os instaladores ficam em [Releases](https://github.com/Sethiiz/everyboard/releases/latest):

- Windows: `.exe`. O instalador não é assinado, então o SmartScreen pode mostrar um aviso.
- Debian / Ubuntu: `.deb`.
- Outras distribuições Linux: `.AppImage` (dê permissão de execução antes de abrir).

## O vault

- `Nome do quadro.lousa`: JSON com um item por linha, bom para versionar no Git.
- `assets/`: imagens. Imagens de itens excluídos continuam na pasta.
- `.lixeira/`: quadros excluídos. Para recuperar um, mova o arquivo de volta.

Se um arquivo mudar por fora com o quadro aberto (Syncthing, Git, outro PC), o Everyboard salva a sua versão como uma cópia "(conflito ...)" e não sobrescreve a outra.

## Compilar

Precisa de Node, pnpm e Rust.

CachyOS / Arch:

    sudo pacman -S --needed webkit2gtk-4.1 base-devel librsvg rust nodejs pnpm
    pnpm install
    pnpm tauri build --no-bundle      # sai em src-tauri/target/release/everyboard

Windows (com o Visual Studio Build Tools, workload de C++):

    pnpm install
    pnpm tauri build --bundles nsis   # sai em src-tauri/target/release/bundle/nsis

O workflow `.github/workflows/build.yml` gera Linux e Windows no GitHub Actions, sem publicar: rode em Actions > build > Run workflow.

## Lançar uma versão

1. Atualize `version` em `package.json`, `src-tauri/tauri.conf.json` e `src-tauri/Cargo.toml` (e rode `cargo check` em `src-tauri` para atualizar o `Cargo.lock`).
2. Faça o commit e envie a tag:

       git tag v0.2.0
       git push origin main v0.2.0

O workflow confere se a tag bate com a versão do app, roda os testes, compila e publica a release com os instaladores.

## Desenvolver

    pnpm tauri dev                    # app
    pnpm dev                          # só a interface, no navegador, salvando no localStorage
    cd src-tauri && cargo test        # testes do vault

| Arquivo | O que faz |
| --- | --- |
| `src/board.ts` | Estado do quadro, desfazer, autosave |
| `src/Canvas.tsx` | Gestos do mouse, atalhos, editor de texto |
| `src/render.ts` | Desenho dos itens, cores e temas |
| `src/geometry.ts` | Colisão, redimensionamento, setas presas |
| `src/Bars.tsx` | Barras de ferramentas |
| `src-tauri/src/vault.rs` | Leitura e gravação no disco |
