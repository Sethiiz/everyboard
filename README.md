# Everyboard

Quadro branco infinito para mouse e teclado. Sem conta e sem nuvem: cada quadro é um arquivo numa pasta sua (o vault).

## Baixar

Os instaladores ficam em [Releases](https://github.com/Sethiiz/everyboard/releases/latest):

- Windows: `.exe`. O instalador não é assinado, então o SmartScreen pode mostrar um aviso.
- Debian / Ubuntu: `.deb`.
- Outras distribuições Linux: `.AppImage` (dê permissão de execução antes de abrir).

O app avisa quando sai uma versão nova e atualiza pelo botão "Atualizar". Para isso consulta o GitHub ao abrir; nenhum quadro é enviado. Cada atualização é assinada, e o app recusa arquivos com assinatura diferente.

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

O workflow confere se a tag bate com a versão do app, roda os testes, compila, assina e publica a release com os instaladores e o `latest.json`, que os apps instalados consultam. A chave de assinatura fica nos segredos `TAURI_SIGNING_PRIVATE_KEY` e `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` do repositório.

## Desenvolver

    pnpm tauri dev                    # app
    pnpm dev                          # só a interface, no navegador, salvando no localStorage
    cd src-tauri && cargo test        # testes do vault
    pnpm lint                         # análise estática (pnpm format corrige)

| Pasta | O que tem |
| --- | --- |
| `src/app` | Tela inicial, miniaturas e abertura dos quadros |
| `src/core` | Estado do quadro, tipos, formato do arquivo e validação |
| `src/canvas` | Mouse, teclado, área de transferência e gestos |
| `src/draw` | Desenho dos itens, inclusive em zoom extremo |
| `src/geometry` | Colisão, curvas, redimensionamento, setas presas |
| `src/actions` | Criar, colar, importar imagem, exportar |
| `src/ui` | Barras, menus e painéis |
| `src/themes` | Cores e temas |
| `src/storage` | Acesso ao disco (app) ou ao navegador (desenvolvimento) |
| `src-tauri/src` | Comandos do app e gravação do vault |
