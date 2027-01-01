# Atualizações

## Quando o app procura

| Momento | Como |
| --- | --- |
| Ao abrir | Consulta o GitHub |
| A cada hora | Consulta o GitHub |
| Quando sai uma release | O [servidor de avisos](infraestrutura.md#servidor-de-avisos) manda um sinal, e o app consulta o GitHub |
| Ao reconectar no servidor de avisos | Consulta o GitHub, para não perder o que saiu enquanto estava fora |

Se o aviso chegar antes de o GitHub mostrar a versão nova, o app tenta de novo depois de 1 minuto. Sem internet, nada aparece e o app funciona normalmente. Versões de desenvolvimento não procuram atualização.

O código fica em `src/app/updates.ts` (quando procurar), `src/app/UpdateNotice.tsx` (aviso) e `src-tauri/src/update.rs` (conferir, baixar e instalar).

## O que acontece ao atualizar

1. Salva o quadro. Se não conseguir, para por aí.
2. Baixa o instalador da release e confere a assinatura.
3. Salva de novo, instala e reabre.

Nada é baixado sem clicar em "Atualizar". "Depois" esconde aquela versão até o app ser reaberto; uma versão mais nova avisa mesmo assim.

## Por que o aviso é seguro

O servidor só diz "dá uma olhada". Versão, endereço e instalador vêm do GitHub, e o app recusa arquivos que não tenham sido assinados com a chave do projeto. Quem controlasse o servidor de avisos conseguiria, no máximo, fazer o app consultar o GitHub.

## `latest.json`

O app lê `https://github.com/Sethiiz/everyboard/releases/latest/download/latest.json`, montado pelo workflow, com a versão e, para cada sistema (`windows-x86_64`, `linux-x86_64-appimage`, `linux-x86_64-deb`), o endereço e a assinatura.
