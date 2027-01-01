# Aparência

## Temas

São 12: seis claros e seis escuros (neutro, vermelho, verde, roxo, azul e amarelo), em `src/themes/palettes.ts`.

- O clique no sol ou na lua troca entre claro e escuro; o botão direito abre as cores daquele modo.
- Cada modo lembra a sua cor. Na primeira abertura, o modo segue o sistema.
- Padrões: branco no claro, verde no escuro.

`themeOf` devolve o tema completo. `applyLook` passa as cores da interface para variáveis CSS; o canvas lê o tema direto.

## Cores dos itens

O arquivo guarda o **nome** da cor, não o valor. Assim, `ink` é escuro no tema claro e claro no escuro, e o mesmo quadro continua legível nos dois.

O marca-texto usa mistura diferente em cada modo: escurece o fundo no claro e é uma tinta transparente no escuro.

## Fundo

O clique no ícone da grade alterna entre pontos, grade e liso, salvo no quadro. A cor, escolhida com o botão direito, é uma preferência do app: uma para o claro, outra para o escuro, válida em todos os quadros.

## Criar um tema

1. Adicione o nome em `TINTS` e a paleta em `THEMES`, nos dois modos. Os ajudantes `light(matiz, saturação)` e `dark(matiz, saturação)` montam uma paleta a partir de uma cor.
2. Confira o contraste dos textos e como ficam as canetas e o marca-texto.
