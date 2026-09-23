# Arquivos-fonte da marca

Os 4 PNG originais em alta resolução (3543x2039) entregues pelo design.
Ficam **fora de `public/`** de propósito: tudo em `public/` é servido como
asset estático e entraria no deploy do Worker (~1,46 MB sem uso).

Os assets do app são derivados destes:

| Origem | Gera |
|---|---|
| CDU 01 AZUL (tinta azul, fundo transparente) | `public/pro-familia-wordmark-light.png` |
| CDU 03 FUNDO AZUL (letras claras) | `public/pro-familia-wordmark-dark.png` — o fundo `#003399` é removido para deixar as letras claras sobre transparente |
| Selo isolado | `public/icons/icon-*.png`, `favicon-*.png`, `pro-familia-logo-*.png` |

Os ícones do PWA são compostos como **fundo azul `#003399` opaco + disco branco +
arte do selo**, reproduzindo o tratamento do selo na CDU 03. O fundo opaco é
essencial: a versão anterior era o selo azul sobre transparente, que sumia em
telas iniciais escuras.
