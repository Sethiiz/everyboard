# Infraestrutura

```
git push da tag ─> GitHub Actions ─> GitHub Releases (instaladores + latest.json)
                        │                        ^
                        │ "saiu versão nova"     │ consulta e download
                        v                        │
                 servidor de avisos ─────────> apps abertos
```

| Peça | Onde | Se cair |
| --- | --- | --- |
| Código e CI | GitHub | Não dá para lançar versões |
| Instaladores e `latest.json` | GitHub Releases | Ninguém baixa nem atualiza; o app segue funcionando |
| Servidor de avisos | VPS Ubuntu, atrás do Caddy | O aviso deixa de ser imediato e chega em até 1 hora |

Os quadros não passam por nenhuma dessas peças.

## Servidor de avisos

`server/avisos.mjs`: Node puro, sem dependências e sem dados guardados. Usa SSE, uma conexão HTTP que fica aberta e em que só o servidor fala.

| Rota | Uso |
| --- | --- |
| `GET /everyboard/avisos` | Conexão dos apps. Recebe `event: release` quando sai versão |
| `POST /everyboard/release` | Chamada pelo workflow com `Authorization: Bearer <senha>`. Responde quantos apps foram avisados |

- Escuta só em `127.0.0.1:8090`; o HTTPS fica com o Caddy.
- Limites: 1000 conexões no total e 20 por IP.
- Manda um sinal de vida a cada 30 s. Se a conexão cair, o app tenta de novo em cerca de 30 s (5 minutos se o servidor responder com erro).

### No servidor

| Caminho | O que é |
| --- | --- |
| `/opt/everyboard/avisos.mjs` | O programa |
| `/etc/systemd/system/everyboard-avisos.service` | O serviço, cópia de `server/everyboard-avisos.service` |
| `/etc/everyboard-avisos.env` | `TOKEN=...`, legível só pelo root |
| `/etc/caddy/Caddyfile` | O bloco abaixo, antes das outras rotas |

```
handle /everyboard/* {
    reverse_proxy localhost:8090
}
```

O serviço roda com um usuário temporário sem privilégios, sistema de arquivos somente leitura e no máximo 96 MB de memória. A máquina é compartilhada com outro projeto, mas os processos são independentes.

### Instalar do zero

Precisa de Node 20 ou mais novo e do Caddy com um domínio apontando para a máquina.

```sh
ssh usuario@servidor 'mkdir -p /opt/everyboard'
scp server/avisos.mjs usuario@servidor:/opt/everyboard/
scp server/everyboard-avisos.service usuario@servidor:/etc/systemd/system/
```

Depois, como root no servidor:

```sh
(umask 077; echo "TOKEN=$(openssl rand -hex 32)" > /etc/everyboard-avisos.env)
systemctl daemon-reload
systemctl enable --now everyboard-avisos
caddy validate --config /etc/caddy/Caddyfile   # depois de adicionar o bloco
systemctl reload caddy
```

> Recarregar o Caddy derruba as conexões abertas de **todos** os serviços atrás dele. Confira antes se há alguém usando.

### Manutenção

```sh
systemctl status everyboard-avisos
journalctl -u everyboard-avisos -n 50
systemctl restart everyboard-avisos     # os apps reconectam sozinhos
```

Para atualizar o programa, copie `avisos.mjs` de novo e reinicie só esse serviço. O deploy é manual.

### Trocar de endereço

O endereço atual contém o IP da máquina. Ao mudar, atualize `src/app/updates.ts`, a CSP em `src-tauri/tauri.conf.json` e o workflow, e lance uma versão. Apps que ainda não atualizaram ficam só com a checagem de hora em hora.

## Segredos

| Segredo no GitHub | Para quê | Se perder |
| --- | --- | --- |
| `TAURI_SIGNING_PRIVATE_KEY` | Assinar as atualizações | **Os apps instalados param de aceitar atualizações** e precisam ser reinstalados à mão |
| `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` | Senha da chave acima | Igual |
| `EVERYBOARD_AVISOS_TOKEN` | Chamar o servidor de avisos | Gere outro e troque nos dois lugares |

O GitHub não mostra um segredo depois de salvo: mantenha uma cópia da chave de assinatura e da senha fora do computador principal. Nenhum deles pode entrar no repositório.

Para trocar a senha do servidor de avisos, mude o `.env` no servidor, reinicie o serviço e atualize o segredo com `gh secret set EVERYBOARD_AVISOS_TOKEN`.
