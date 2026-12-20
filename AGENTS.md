# Padrão das fotos do portfólio

- Ao adicionar uma foto, registre em `site/visual/fotos.json` a câmera (`camera`), a lente (`lens`), o ISO (`iso`), a velocidade do obturador (`shutter`) e a abertura (`aperture`). Use os valores exatos informados pelo usuário ou disponíveis nos metadados. Se algum dado não estiver disponível, indique qual está faltando e deixe o campo em branco ou ausente.
- Preserve o formato da galeria. A primeira linha técnica mostra a câmera e a lente, por exemplo `Sony α7 IV · 28-70mm` ou `Sony α7 IV · 20-200mm`. Para lentes zoom, mostre a faixa completa e registre a distância focal usada na captura em `focalLength` quando esse dado estiver disponível.
- Mantenha a exposição na ordem e no formato atuais, por exemplo `ISO 6400 · 1/4000 s · f/8`. Use os valores correspondentes a cada foto.
