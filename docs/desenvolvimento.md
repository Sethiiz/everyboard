# Desenvolvimento

    pnpm install
    pnpm tauri dev                # o app
    pnpm dev                      # só a interface, em http://localhost:1420

No navegador, os quadros ficam no `localStorage`, separados do vault, e não há busca de atualização.

## Verificar

    pnpm lint                     # Biome (pnpm format corrige)
    pnpm build                    # tipos e build da interface
    cd src-tauri && cargo test    # testes do vault

Os testes do Rust cobrem o ciclo de um quadro, mudança externa, nomes que tentariam sair do vault e imagens repetidas. A interface ainda não tem testes automatizados no repositório.

## Servidor de avisos

    TOKEN=$(openssl rand -hex 32) node server/avisos.mjs    # porta 8090, mude com PORT

## Convenções

- Código sem comentários: nomes claros, e o porquê vai para esta pasta.
- Textos da interface em português.
- Toda mudança nos itens passa pelo `Board`, para entrar no desfazer e no salvamento.
- Mudou o formato de um item? Atualize `types.ts`, `validate.ts` e [Vault e arquivos](vault-e-arquivos.md). Versões antigas recusam tipos que não conhecem.
- Não use as correções "unsafe" do Biome sem testar: uma delas já quebrou a digitação nos post-its.

## Nomes que não podem mudar

| O quê | Por quê |
| --- | --- |
| `br.gerbi.lousa` | Identifica o app; trocar faria ele esquecer o vault e as preferências |
| Extensão `.lousa` e `"app": "lousa"` | Os quadros existentes deixariam de abrir |
| Chaves `lousa:*` | As preferências seriam perdidas |
