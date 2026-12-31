# Relatos dos jogadores / Player reports

O jeito mais fácil de relatar é pelo app ou pelo [site](https://vicecodex.github.io/), em **Comunidade**: ele pergunta o que é, se é novo e se tem spoiler, mostra o que já existe de parecido e abre o issue preenchido. Any language is fine. Nunca anexe o seu save.

## Antes de pôr algo no guia

1. **Já existe?** Procurar o nome, em português e no original, em `src/content`, `public/data` e `public/map/map.json`, e nos issues abertos e fechados. Repetido: etiqueta `duplicate`, com o link do primeiro. Se o repetido traz algo a mais, completa o que já existe.
2. **É assim mesmo?** Conferir em pelo menos uma fonte independente (wiki, guia, vídeo) ou no jogo. Sem confirmação, fica com a etiqueta `needs-check` e não entra.
3. **Tem spoiler?** O que o relato marca como spoiler fica escondido até a pessoa abrir.
4. **Texto nosso.** Não copiar o texto nem a imagem da fonte. A foto de quem relatou só entra com a permissão da pessoa.
5. **Crédito.** O usuário do GitHub de quem relatou vai no guia e nas novidades da versão (`src/content/news.json`).

O que é só conteúdo (locais, avisos, guias) entra em `community/content.json` e chega a todo mundo sem versão nova.

## Adding a language

The code is written in Portuguese. When it is built, `tools/i18n.mjs` swaps each sentence for its translation.

1. Copy `src/i18n/en.json` to `src/i18n/<code>.json` and translate the values, never the keys. `{0}`, `{1}` stand for numbers and names: keep them, in any order.
2. Add the language to `LANGS` in `src/i18n.ts`, and its number format to `LOCALE` in `src/strings.ts`.
3. Names of the places on the map go in `public/map/text-<code>.json`, made by `tools/map_text.py`.
4. `npm run lang` lists what is still missing. Sentences that stay the same in every language are in `tools/i18n-same.json`.
