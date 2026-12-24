# TAURA

App de saúde e redução de danos pra quem usa, usou ou pensa em usar hormônio. PWA em JavaScript puro: sem biblioteca, sem servidor e sem conta. Os dados ficam só no aparelho da pessoa.

No ar em https://chrismello0211.github.io/taura/

## Publicar uma versão nova

1. Mude o número em `sw.js` (`VERSAO`) e em `base.js` (`TAURA_VERSAO`). Os dois têm que ser iguais.
2. Suba os arquivos na branch `main`. O GitHub Pages atualiza sozinho.
3. Quem já usa vê o aviso "Tem versão nova" e atualiza com um toque.

Arquivo novo do app precisa entrar também na lista `ARQUIVOS` do `sw.js`, senão ele não abre sem internet.

## Onde fica cada coisa

| Arquivo | O que tem |
| --- | --- |
| `catalogo.js` | as substâncias |
| `dados.js` | exames, conselhos, misturas, SOS, guias, mitos, glossário e fontes |
| `base.js` | contas, regras e gravação no aparelho |
| `telas.js` | as telas |
| `relatorio.js` | PDF, agenda, backup cifrado e senha |
| `abertura.js`, `touro.js`, `malha.js` | filme de abertura, motor 3D e malha do touro |
| `fonte/` | escultura do touro em C e o caminho até a malha, a foto e os ícones |
| `tests/` | testes |

## Testar

```
node tests/logica.js
node tests/laudos.js
python3 tests/fluxos.py
python3 tests/varre.py
```

Os dois últimos usam Playwright com o Chrome instalado.

## Limite do conteúdo

O app não traz dose, ciclo, combinação, diluição nem passo a passo de aplicação, e isso é de propósito.
