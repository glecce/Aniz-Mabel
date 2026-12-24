# Aniz Mabel

O endereço principal é [anizmabel.com](https://anizmabel.com/). A entrada reúne [Photos](https://anizmabel.com/photos/), [Videos](https://anizmabel.com/videos/), [Writing](https://anizmabel.com/writing/), [Music](https://anizmabel.com/music/) e [AI Creations](https://anizmabel.com/ai/), além da [loja](https://anizmabel.com/shop/) e de [Jobs](https://anizmabel.com/jobs/).

## Onde editar

| Arquivo ou pasta | O que controla |
|---|---|
| `site/index.html` e `site/assets/inicio.css` | Página inicial e estilo de Texto e Música |
| `site/assets/cores.css` | Cores compartilhadas por todo o site |
| `site/writing/` | Biblioteca de textos e página de leitura |
| `site/music/index.html` | Projetos musicais |
| `site/shop/index.html` | Página da loja |
| `site/jobs/index.html` | Página de trabalhos |
| `site/photos/index.html` | Canvas de Photos e visualizador de fotos |
| `site/visual/canvas.css` e `site/visual/canvas.js` | Aparência e movimentação do canvas |
| `site/visual/galeria.js` | Carregamento das fotos, dados técnicos e navegação entre imagens |
| `site/visual/fotos.json` | Ordem, títulos, endereços, data, localização, câmera e exposição das fotos |
| `site/visual/trabalhos.json` | Catálogo de projetos que podem aparecer nos arquivos por país |
| `site/map/content.json` | Links adicionais de artes visuais, escrita e música por país |
| `site/assets/fotos/` | Miniaturas e versões ampliadas que o próprio site serve |
| `site/_redirects` | Encaminha os endereços antigos no Cloudflare Pages |

## Ver no computador

Abra a pasta **Aniz Mabel** no VS Code e use **Go Live**. O endereço é [127.0.0.1:5500](http://127.0.0.1:5500/). Outra opção é rodar no terminal:

```sh
python3 -m http.server 8787 --bind 127.0.0.1 --directory site
```

Nesse caso, abra a [prévia na porta 8787](http://127.0.0.1:8787/).

## Publicar um texto

Publique no [Substack](https://meucpfporextenso.substack.com/). No Cloudflare Pages, `functions/writing/feed.xml.js` consulta o RSS público com 15 minutos de cache. A biblioteca exibe os textos disponíveis no feed. Para escolher a miniatura, defina a colagem como capa da publicação no Substack. As miniaturas mostram a imagem inteira com cantos arredondados e preservam as proporções originais. O link para o arquivo do Substack dá acesso às publicações anteriores.

A prévia local usa a cópia de `site/writing/feed.xml`, que também serve de reserva se o Substack estiver indisponível. Essa cópia é estática e pode ser atualizada com o [RSS da publicação](https://meucpfporextenso.substack.com/feed).

## Publicar uma foto

1. Envie a cópia para web ao [bucket do Cloudflare R2](https://dash.cloudflare.com/?to=/:account/r2/overview). Para usar chaves como `fotos/tejo.webp`, o bucket precisa estar vinculado a `media.anizmabel.com`. Uma URL pública HTTPS também funciona.
2. Edite `site/visual/fotos.json` ou use o comando abaixo. `--ampliada` é opcional. Para ver todas as opções de metadados, rode `npm run foto -- --help`.
3. Rode `npm run check` e envie o commit ao GitHub. O Cloudflare Pages publica a pasta `site/` a cada push em `main`, depois de rodar a mesma verificação.

```sh
npm run foto -- fotos/tejo.webp "Late afternoon on the Tagus" --ampliada fotos/tejo-grande.webp --cidade Lisbon --pais Portugal --data 2026-10-15
```

## Escolher as fotos do canvas

O canvas de Photos usa as fotos de `site/visual/fotos.json`. A ordem no arquivo determina a posição inicial e a sequência de visualização. Use `"wall": false` para ocultar uma foto do canvas mantendo-a no catálogo e no arquivo por país.

Explore o canvas arrastando, rolando ou usando as setas do teclado. Clique em uma foto para ampliá-la.

## Publicar um vídeo

Adicione uma entrada à lista `video` de `site/visual/trabalhos.json`, com `title` e `src` para o endereço do vídeo. Use `preview` para um MP4 leve e sem áudio que se repete no canvas. Informe `width` e `height` do vídeo original, `description` para a descrição e `country` para incluir o vídeo também no arquivo por país. Se necessário, indique o tipo e os codecs do original em `sourceType` e uma versão H.264 em `fallback`.

## Publicar uma criação de IA

Adicione uma entrada a `site/ai/creations.json` com `title`, `type` (`image` ou `video`) e `src` (o endereço do arquivo). Use `alt` para descrever uma imagem, `poster` para a capa de um vídeo e `description` para a descrição da obra. Depois rode `npm run check`.

## Arquivos por país

O [mapa-múndi](https://anizmabel.com/map/) abre um canvas próprio para cada país. Cada canvas mostra o nome, a bandeira e o conteúdo de visual, escrita e música daquele país. Uma foto com `"country": "Portugal"` em `site/visual/fotos.json` aparece na galeria e no [arquivo de Portugal](https://anizmabel.com/map/country/?country=PT). Para incluir um projeto de vídeo, colagem, pintura ou Jobs, adicione o campo `country` à sua entrada em `site/visual/trabalhos.json`.

Para ligar uma publicação ao mapa, acrescente um item à lista `visual`, `writing` ou `music` de `site/map/content.json`. Informe `country`, `title` e `href`. Em `country`, use o nome em inglês ou o código de duas letras. Em `href`, use o endereço da publicação, como o link público HTTPS de um artigo no Substack. O link de um tema pode ser compartilhado, como [escrita em Portugal](https://anizmabel.com/map/country/?country=PT&theme=writing).

Escreva os títulos, descrições e nomes de lugares em inglês para novas publicações.
