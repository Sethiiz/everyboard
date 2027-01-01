# Everyboard

Quadro branco infinito para mouse e teclado. Sem conta e sem nuvem: cada quadro é um arquivo numa pasta sua.

- **Zoom praticamente sem limite**, para dentro e para fora
- Caneta com suavização, marca-texto, post-its, formas, texto e imagens
- Setas que curvam e acompanham os blocos
- 12 temas, claros e escuros
- Exporta PNG e guarda os quadros em JSON, bom para Git e Syncthing
- Avisa quando sai versão nova e atualiza com um clique

## Baixar

Em [Releases](https://github.com/Sethiiz/everyboard/releases/latest):

| Sistema | Arquivo |
| --- | --- |
| Windows | `.exe`. Não tem certificado, então o SmartScreen pode avisar: "Mais informações" > "Executar assim mesmo" |
| Debian / Ubuntu | `.deb` |
| Outros Linux | `.AppImage` (dê permissão de execução antes de abrir) |

Ao abrir, escolha uma pasta para guardar os quadros e pronto. Os atalhos estão no ícone de teclado do app e no [guia de uso](docs/uso.md).

## Privacidade

Seus quadros não saem do computador. O app usa a internet só para atualizações: consulta o GitHub e mantém uma conexão com um servidor que avisa quando sai uma versão. [Detalhes](docs/seguranca.md).

## Desenvolver

Precisa de Node, pnpm e Rust.

    pnpm install
    pnpm tauri dev      # o app
    pnpm dev            # só a interface, no navegador

Feito com Tauri 2, React, TypeScript e Canvas 2D.

## Documentação

| | |
| --- | --- |
| [Uso](docs/uso.md) | [Vault e arquivos](docs/vault-e-arquivos.md) |
| [Arquitetura](docs/arquitetura.md) | [Canvas e gestos](docs/canvas-e-gestos.md) |
| [Desenho e zoom](docs/desenho-e-zoom.md) | [Aparência](docs/aparencia.md) |
| [Atualizações](docs/atualizacoes.md) | [Infraestrutura](docs/infraestrutura.md) |
| [Build e releases](docs/build-e-releases.md) | [Desenvolvimento](docs/desenvolvimento.md) |
| [Segurança](docs/seguranca.md) | |
