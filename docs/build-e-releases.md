# Build e releases

## Compilar no seu PC

Precisa de Node 22, pnpm 11 e Rust.

**Windows**, com o Visual Studio Build Tools (workload de C++):

    pnpm install
    pnpm tauri build --bundles nsis   # src-tauri/target/release/bundle/nsis

**Arch / CachyOS:**

    sudo pacman -S --needed webkit2gtk-4.1 base-devel librsvg rust nodejs pnpm
    pnpm install
    pnpm tauri build --no-bundle      # src-tauri/target/release/everyboard

`src-tauri/target` passa fácil de 3 GB e pode ser apagada; a próxima compilação só demora mais.

## Lançar uma versão

1. Atualize `version` em `package.json`, `src-tauri/tauri.conf.json` e `src-tauri/Cargo.toml`, e rode `cargo check` em `src-tauri` para atualizar o `Cargo.lock`.
2. Faça o commit e envie com a tag:

       git tag v0.2.0
       git push origin main v0.2.0

## O que o workflow faz

`.github/workflows/build.yml`, a cada tag `v*`:

1. Confere se a tag bate com a versão do app.
2. No Ubuntu e no Windows: lint, auditoria das dependências, build da interface e testes do Rust.
3. Gera e assina `.deb`, `.AppImage` e `.exe`.
4. Monta o `latest.json` e publica a release.
5. Chama o servidor de avisos. Se ele estiver fora do ar, a release sai do mesmo jeito.

Para só testar a compilação, rode em Actions > build > Run workflow: sem tag, nada é publicado.

`src-tauri/tauri.release.conf.json` liga os arquivos assinados e só é usado no workflow, para a compilação local não exigir a chave.

## Se der errado

| Sintoma | Causa provável |
| --- | --- |
| `minimumReleaseAge` no `pnpm install` | O pnpm recusa pacotes publicados há menos de 24 h. Espere, não desligue a trava |
| "a tag é vX" | Faltou atualizar a versão em um dos arquivos |
| `Cargo.lock` desatualizado | Rode `cargo check` e inclua o arquivo no commit |
