# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
Escolha do usuário: Rust e React. Juntos num app Tauri: o Rust lê o save e o React desenha a tela.

## Users
Quem joga o modo história do GTA 6 no PC e quer chegar aos 100%. Confirmado pelo usuário: o app fica aberto num segundo monitor, ao lado do jogo.

## Product Purpose
Ler o save do jogo e mostrar o que já foi feito e o que falta para os 100%. Páginas: Início, Mapa, Guia 100%, Conquistas, Pesquisa e Configurações.

## Positioning
O progresso vem do próprio save, sem marcar tudo à mão. O que o save não informa por local é mostrado como contagem, e a marcação no mapa fica com o jogador.

## Operating Context
Segundo monitor, com o jogo rodando em um dos ports do VIceStation. O jogo salva sozinho durante a partida e o app acompanha.

## Capabilities and Constraints
- Só leitura: nunca grava no save, no jogo nem na memória dele. Só modo história.
- Nenhum arquivo do jogo é distribuído.
- Leitor de save, conquistas e segunda tela vêm do VIceStation (GPL-3.0); ideia e fluxo de uso, do Pywel Codex. Licença do VIce Codex: GPL-3.0.
- Mapa: Open GTA 6 Map (CC BY 4.0). Nomes do save: gta6-hash-database (MIT). Crédito visível no app.
- O app diz quando um número é do save e quando foi marcado à mão.
- Depois (pedido do usuário): o mapa segue tanto o Jason quanto a Lucia.
- Sistemas: Windows, Linux (AppImage, deb, rpm), Mac e site. Em aberto: posição ao vivo pelo VIceMenu.

## Brand Commitments
- Organização das páginas: a do Pywel Codex (pedido do usuário). Barra no topo, abas por área no guia, blocos por categoria, próximos objetivos.
- Nome sempre "VIce Codex", com V e I maiúsculos. Autor: Nicknrss.
- Visual inspirado no VIceStation, não uma cópia. Só a barra de abas é igual à dele. Arte do jogo ao fundo, letra Barlow.
- O VIceStation 3.8.0 só será publicado junto com o VIce Codex (decisão do usuário).
- Textos em português do Brasil, com acentuação correta. Outros idiomas depois.

## Evidence on Hand
- Saves reais, de cerca de 9% a 99% da história, usados só em testes locais. Nunca entram no repositório.
- Cerca de 10 mil locais com texto em português. 55 conquistas traduzidas no VIceStation.
- Não há depoimentos, números de uso nem arte oficial. Não inventar.

## Product Principles
1. O que falta vem antes do que já foi feito.
2. Nunca afirmar o que o save não diz.
3. Uma olhada do outro monitor deve bastar.
4. Nada interrompe quem está jogando.

- Depois do app: um site do VIce Codex (pedido do usuário em 2026-12-30), com o mesmo tema.
