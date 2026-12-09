# Aniz Mabel

O endereço principal é [anizmabel.com](https://anizmabel.com/). A entrada reúne [Texto](https://anizmabel.com/writing/), [Visual](https://anizmabel.com/visual/) e [Música](https://anizmabel.com/music/).

## Onde editar

| Arquivo ou pasta | O que controla |
|---|---|
| `site/index.html` e `site/assets/inicio.css` | Página inicial e estilo de Texto e Música |
| `site/assets/cores.css` | Cores compartilhadas por todo o site |
| `site/writing/index.html` | Publicações escritas |
| `site/music/index.html` | Projetos musicais |
| `site/visual/index.html`, `wall.css` e `wall.js` | Parede de quadros em Visual e visualizador de fotos e filmes |
| `site/visual/parede.json` | Seleção e ordem dos quadros em Visual |
| `site/visual/estilo.css` | Aparência da galeria no arquivo por país |
| `site/visual/galeria.js` | Carregamento das fotos, dados técnicos e navegação entre imagens |
| `site/visual/fotos.json` | Ordem, títulos, endereços, data, localização, câmera e exposição das fotos |
| `site/visual/trabalhos.json` | Arquivo de projetos antigos usado pelo mapa |
| `site/map/content.json` | Links adicionais de artes visuais, escrita e música por país |
| `site/assets/fotos/` | Miniaturas e versões ampliadas que o próprio site serve |
| `site/_redirects` | Encaminha os endereços antigos para `/visual/` no Cloudflare Pages |

## Ver no computador

Abra a pasta **Aniz Mabel** no VS Code e use **Go Live**. O endereço é [127.0.0.1:5500](http://127.0.0.1:5500/). Outra opção é rodar no terminal:

```sh
python3 -m http.server 8787 --bind 127.0.0.1 --directory site
```

Nesse caso, abra a [prévia na porta 8787](http://127.0.0.1:8787/).

## Publicar uma foto

1. Envie a cópia para web ao [bucket do Cloudflare R2](https://dash.cloudflare.com/?to=/:account/r2/overview). Para usar chaves como `fotos/tejo.webp`, o bucket precisa estar vinculado a `media.anizmabel.com`. Uma URL pública HTTPS também funciona.
2. Edite `site/visual/fotos.json` ou use o comando abaixo. `--ampliada` é opcional. Para ver todas as opções de metadados, rode `npm run foto -- --help`.
3. Rode `npm run check` e envie o commit ao GitHub. O Cloudflare Pages publica a pasta `site/` a cada push em `main`, depois de rodar a mesma verificação.

```sh
npm run foto -- fotos/tejo.webp "Late afternoon on the Tagus" --ampliada fotos/tejo-grande.webp --cidade Lisbon --pais Portugal --data 2026-10-15
```

## Escolher o que vai para a parede

O catálogo de fotos continua inteiro no site. Só as obras listadas em
[`site/visual/parede.json`](site/visual/parede.json) aparecem em Visual, na ordem do arquivo.
Pode editar essa lista no GitHub/VS Code ou usar:

```sh
npm run parede -- lista
npm run parede -- foto DSC04398 --moldura walnut
npm run parede -- filme filme-do-tejo "A film by the Tagus" --video videos/tejo.mp4 --capa videos/tejo.webp
npm run parede -- tirar DSC07284
npm run check
```

O ID da foto deve existir no catálogo.
Os comandos adicionam a obra no início da lista. Tirar um quadro não apaga o arquivo
nem remove a foto do catálogo por país. Para uma foto nova, cadastre-a com
`npm run foto` e depois adicione seu ID à parede. A capa do vídeo é obrigatória,
pois é o que aparece no quadro até o visitante clicar. Use chaves do R2 ou
endereços HTTPS públicos e permanentes. Para filmes com falas, é possível adicionar
`captions` (arquivo WebVTT na mesma origem ou com CORS), `captionLabel` e
`captionLanguage`. Para capas verticais, inclua `width` e `height` do arquivo na lista.

As páginas antigas de vídeos, colagens, pinturas e Jobs redirecionam para
`/visual/`. A publicação continua pelo fluxo já existente do Cloudflare Pages.

## Arquivos por país

O [mapa-múndi](https://anizmabel.com/map/) reúne visual, escrita e música por país. Uma foto com `"country": "Portugal"` em `site/visual/fotos.json` aparece na galeria e no [arquivo de Portugal](https://anizmabel.com/map/country/?country=PT). Para incluir um projeto de vídeo, colagem, pintura ou Jobs, adicione o campo `country` à sua entrada em `site/visual/trabalhos.json`.

Para ligar uma publicação ao mapa, acrescente um item à lista `visual`, `writing` ou `music` de `site/map/content.json`. Informe `country`, `title` e `href`. Em `country`, use o nome em inglês ou o código de duas letras. Em `href`, use o endereço da publicação, como `/writing/` ou um link público HTTPS. O link de um tema pode ser compartilhado, como [escrita em Portugal](https://anizmabel.com/map/country/?country=PT&theme=writing).

Escreva os títulos, descrições e nomes de lugares em inglês para novas publicações.
