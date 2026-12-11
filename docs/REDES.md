# Redes: YouTube, Facebook e Instagram

O mesmo episódio sai nas três redes, e cada legenda leva às outras duas. O envio é feito por `tools/publicar.mjs` pelas APIs oficiais. As chaves ficam no `.env`, que não vai para o Git nem para o molde.

## 1. Conectar (uma vez por canal)

Quem é dono das contas faz os logins. O Claude nunca digita senha.

### YouTube
1. Em console.cloud.google.com, crie um projeto (ex.: "StoryForge publicar").
2. Em **APIs e serviços → Biblioteca**, ative a **YouTube Data API v3**.
3. Em **Tela de consentimento OAuth**, escolha **Externo**, preencha nome e e-mail e adicione o escopo `.../auth/youtube`. Depois clique em **Publicar app** (status "Em produção"). Em "Teste", o login vence em 7 dias. O aviso de "app não verificado" no login é normal: o app é só seu.
4. Em **Credenciais → Criar credenciais → ID do cliente OAuth → App para computador**, copie o ID e a chave secreta.
5. No `.env`:
   ```
   YT_CLIENT_ID=...
   YT_CLIENT_SECRET=...
   ```
6. `node tools/publicar.mjs login-youtube`: abra o link, entre com a conta do canal e aceite.
7. Para a miniatura subir, o canal precisa estar verificado por telefone (youtube.com/verify).

### Facebook e Instagram (Meta)
1. Passe o Instagram para conta **profissional** (Criador de conteúdo) e ligue-o à **página do Facebook** do canal (Instagram → Configurações → Central de contas, ou pela própria página).
2. Em developers.facebook.com, crie um app do tipo **Empresa**. Ele fica em modo de desenvolvimento e não precisa de revisão porque só posta nas suas contas.
3. Em **Configurações do app → Básico**, copie o ID e a chave secreta do app.
4. Abra o **Graph API Explorer**, escolha o seu app e gere um token de usuário com: `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`, `instagram_basic`, `instagram_content_publish`, `business_management`.
5. No `.env` (o token de usuário some sozinho depois do login):
   ```
   META_APP_ID=...
   META_APP_SECRET=...
   META_USER_TOKEN=...
   META_PAGE_NAME=Nome exato da página
   ```
6. `node tools/publicar.mjs login-meta`: guarda o token da página (não vence) e o ID do Instagram.

## 2. Publicar um episódio

```
node tools/publicar.mjs enviar "<canal>\SERIES\<SÉRIE>\EPISODIOS PRONTOS\Episodio NN - <título>"
```
O vídeo sobe no YouTube como **privado**, já com miniatura. Alguém assiste ali e confere título, descrição e capítulos.

Só com o "sim" explícito de quem é dono:
```
node tools/publicar.mjs publicar "<mesma pasta>"
```
Esse comando torna o vídeo do YouTube público, posta o vídeo na página do Facebook (com o link do YouTube no 1º comentário) e posta o Reel no Instagram. Se cair no meio, é só rodar de novo: o `ids.json` do kit guarda o que já saiu.

Depois de publicar:
- Fixe no YouTube o comentário com a palavra do vídeo e a pergunta do episódio.
- Ponha o link do episódio na bio do Instagram e faça um story com figurinha de link.
- Responda os comentários na primeira hora.

## 3. O método

### O que cada rede mede
| Rede | O que pesa | Consequência |
|---|---|---|
| YouTube | Escolha por espectador: clicar, assistir e sair satisfeito (pesquisas, curtidas, "não recomendar"). Desde 10/2026, original ganha e reenvio sem nada novo perde. | Miniatura e título prometem o que o vídeo entrega, sem isca. Capítulos, playlist da série e tela final. |
| Instagram | Tempo médio assistido, curtidas por alcance e **envios por DM** por alcance. Envio pesa mais com quem ainda não segue. Hashtag quase não dá alcance. | Os 3 primeiros segundos seguram ou perdem. A legenda pede para mandar a alguém. 3 a 5 hashtags só para dizer o assunto. |
| Facebook | Conteúdo original. Repostagem perde alcance e monetização. Vídeo longo monetiza com anúncios e Reels trazem seguidor. | Episódio inteiro na página. Link no 1º comentário, nunca na legenda. |

### Retenção dentro do vídeo (regra do roteiro, junto de `retencao-e-clareza`)
1. **Gancho em 3 s:** a primeira fala já é o perigo ou a pergunta, sem apresentação nem vinheta antes.
2. **Ciclos abertos:** uma pergunta aberta a cada 30–60 s, que só se fecha depois. Toda resposta abre a próxima pergunta.
3. **Mudança de ritmo a cada 20–40 s:** corte de cena, cartão, dica de sobrevivência ou "na vida real".
4. **Pedido na hora certa:** uma só pausa do canal, perto da metade, para inscrição, like e a palavra no comentário (skill `criar-video`, passo 2). Nunca no começo nem no meio do suspense.
5. **Fim que puxa:** a pergunta "o que você faria?", a tela final para o próximo episódio e a playlist.

### Legendas (publicacao.md)
Cada rede tem a sua seção. O script recusa o kit se faltar alguma:

```
## Descrição            (YouTube: até 5000 caracteres, sem < >)
<2–3 frases em "você", com o gancho do episódio>
<a pergunta para comentar>
CAPÍTULOS ...
Siga a série também:
Instagram (bastidores e trechos): <link do perfil>
Facebook: <link da página>
<créditos, fontes, "vozes geradas por computador">

## Legenda Instagram    (até 2200 caracteres, no máx. 5 hashtags)
<gancho em 1 linha: aparece antes do "mais">
<a pergunta> · Manda pra quem não sobreviveria a isso.
Episódio completo no YouTube e no Facebook: link na bio.
#animacao #suspense #<série>

## Legenda Facebook
<gancho + pergunta>
Também no YouTube e no Instagram (<@perfil>). O link vai no 1º comentário.

## Tags                 (YouTube, separadas por vírgula)
<série>, animação, suspense, ...
```

### Ritmo
- Mesmo dia e hora toda semana. Primeiro o YouTube, depois Facebook e Instagram no mesmo dia.
- Título e miniatura: até 3 opções no kit. O YouTube Studio deixa testar miniaturas ("Testar e comparar").
- Uma playlist por série, na ordem dos episódios.

### Limite atual
O motor só faz vídeo horizontal. No Instagram, o episódio horizontal de vários minutos sai como Reel, mas rende menos do que um corte vertical de 30–60 s. Fazer esse corte vertical exige mudar o motor, e isso só com aprovação.

Fontes (consultadas em 2026-12-10; quase todas são análises de terceiros sobre falas oficiais):
- YouTube: [outlierkit](https://outlierkit.com/resources/youtube-algorithm-updates/), [air.io](https://air.io/en/trending/youtube-algorithm-in-2026-month-by-month-changes-that-affect-your-views)
- Instagram: [dataslayer](https://www.dataslayer.ai/blog/instagram-algorithm-2025-complete-guide-for-marketers), [zoomsphere](https://www.zoomsphere.com/blog/instagram-algorithm-2026-what-actually-gets-reach)
- Facebook: [iceboxdesigns](https://iceboxdesigns.co.uk/blog/facebook-2026-reach-rules-original-content-reels/), [whattoupload](https://www.whattoupload.com/blog/facebook-reels-monetization)
- Cota da API: [tesselith](https://tesselith.com/blog/youtube-data-api-upload)
