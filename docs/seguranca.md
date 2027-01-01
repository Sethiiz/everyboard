# Segurança

## Proteções

| Risco | Como é tratado |
| --- | --- |
| Quadro ou texto colado malicioso | Cada item é validado antes de entrar; itens inválidos são recusados |
| HTML num post-it | O texto é desenhado no canvas, nunca interpretado |
| Acesso fora do vault | O Rust recusa nomes com `/`, `\`, `..`, caracteres de controle e nomes reservados do Windows |
| Código ou conexões indevidas na janela | A CSP só permite os arquivos do app e, para conexões, a comunicação interna e o servidor de avisos |
| Atualização falsa | Assinatura conferida no Rust antes de instalar |
| Aviso falso de versão | O `POST` exige senha; mesmo com ela, o app só consulta o GitHub |
| Dependência comprometida | Lockfiles fixos, `pnpm audit` no workflow, espera de 24 h do pnpm e actions presas a um commit |

## O que sai do seu computador

- A consulta ao GitHub e o download da atualização.
- A conexão com o servidor de avisos. Ele usa o IP só para limitar conexões, na memória, e não o grava.

Como em qualquer acesso à internet, os dois serviços enxergam o seu IP. Quadros, nomes e imagens nunca são enviados.

## Limites conhecidos

- Os quadros **não são criptografados**: quem acessa a pasta lê tudo.
- O instalador não tem certificado do Windows, então o SmartScreen pode avisar.
- O endereço do servidor de avisos é público, porque está no código do app.
- As dependências do Rust não são auditadas no workflow, só as de JavaScript.
