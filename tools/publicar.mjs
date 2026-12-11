// Publica um episódio entregue no YouTube, Facebook e Instagram pelas APIs oficiais. Chaves no .env (fora do Git).
// Uso:
//   node tools/publicar.mjs login-youtube         uma vez: abre o login do Google e guarda YT_REFRESH_TOKEN
//   node tools/publicar.mjs login-meta            uma vez: troca META_USER_TOKEN pelo token da página e acha o Instagram
//   node tools/publicar.mjs enviar "<pasta>"      sobe no YouTube como PRIVADO, com miniatura (ninguém vê)
//   node tools/publicar.mjs publicar "<pasta>"    só com OK: YouTube público, vídeo na página do Facebook, Reel no Instagram
// <pasta> = a do episódio em EPISODIOS PRONTOS (tem o MP4 e o "Kit de publicacao").
import {existsSync, openAsBlob, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import {createServer} from 'node:http';
import path from 'node:path';

const ENV = path.join(import.meta.dirname, '..', '.env');
const GRAPH = 'https://graph.facebook.com/v23.0';

// Seções "## Nome" do publicacao.md.
export function secoes(md) {
  const out = {};
  for (const parte of md.split(/^## /m).slice(1)) {
    const [nome, ...resto] = parte.split('\n');
    out[nome.trim()] = resto.join('\n').trim();
  }
  return out;
}

export function textos(md) {
  const s = secoes(md);
  const titulo = s['Título']?.match(/\*\*Recomendado:\*\*\s*(.+)/)?.[1].trim();
  const t = {
    titulo,
    youtube: s['Descrição'],
    instagram: s['Legenda Instagram'],
    facebook: s['Legenda Facebook'],
    tags: (s['Tags'] ?? '').split(',').map((x) => x.trim()).filter(Boolean),
  };
  for (const k of ['titulo', 'youtube', 'instagram', 'facebook']) if (!t[k]) throw new Error(`publicacao.md sem ${k} (seções: Título com **Recomendado:**, Descrição, Legenda Instagram, Legenda Facebook)`);
  if (t.titulo.length > 100 || /[<>]/.test(t.titulo)) throw new Error('Título: até 100 caracteres, sem < >');
  if (t.youtube.length > 5000 || /[<>]/.test(t.youtube)) throw new Error('Descrição do YouTube: até 5000 caracteres, sem < >');
  if (t.instagram.length > 2200) throw new Error('Legenda do Instagram: até 2200 caracteres');
  if ((t.instagram.match(/#\w/gu) ?? []).length > 5) throw new Error('Instagram: no máximo 5 hashtags');
  return t;
}

function env() {
  process.loadEnvFile(ENV);
  return process.env;
}

function guardar(chaves) {
  let txt = existsSync(ENV) ? readFileSync(ENV, 'utf8') : '';
  for (const [k, v] of Object.entries(chaves)) {
    const linha = v === null ? '' : `${k}=${v}\n`;
    txt = new RegExp(`^${k}=.*\\n?`, 'm').test(txt) ? txt.replace(new RegExp(`^${k}=.*\\n?`, 'm'), linha) : txt + (txt.endsWith('\n') || !txt ? '' : '\n') + linha;
  }
  writeFileSync(ENV, txt);
}

async function pedir(url, init = {}) {
  const r = await fetch(url, init);
  const corpo = await r.text();
  if (!r.ok) throw new Error(`${init.method ?? 'GET'} ${url.split('?')[0]} → ${r.status}: ${corpo}`);
  return corpo ? JSON.parse(corpo) : {};
}

function episodio(pasta) {
  const kit = path.join(pasta, 'Kit de publicacao');
  const mp4 = readdirSync(pasta).find((f) => f.endsWith('.mp4'));
  if (!mp4 || !existsSync(kit)) throw new Error(`Pasta sem MP4 ou sem "Kit de publicacao": ${pasta}`);
  const ids = path.join(kit, 'ids.json');
  return {
    video: path.join(pasta, mp4),
    miniatura: path.join(kit, 'miniatura.jpg'),
    t: textos(readFileSync(path.join(kit, 'publicacao.md'), 'utf8')),
    ids: existsSync(ids) ? JSON.parse(readFileSync(ids, 'utf8')) : {},
    salvar: (o) => writeFileSync(ids, JSON.stringify(o, null, 2)),
  };
}

// ---------- YouTube ----------
async function tokenYoutube(e) {
  const r = await pedir('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({client_id: e.YT_CLIENT_ID, client_secret: e.YT_CLIENT_SECRET, refresh_token: e.YT_REFRESH_TOKEN, grant_type: 'refresh_token'}),
  });
  return {Authorization: `Bearer ${r.access_token}`};
}

async function loginYoutube() {
  const e = env();
  const servidor = createServer();
  await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
  const redirect = `http://127.0.0.1:${servidor.address().port}`;
  const url = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
    client_id: e.YT_CLIENT_ID, redirect_uri: redirect, response_type: 'code', access_type: 'offline', prompt: 'consent',
    scope: 'https://www.googleapis.com/auth/youtube',
  });
  console.log('Abra no navegador e entre com a conta do canal:\n' + url);
  const code = await new Promise((ok) => servidor.on('request', (req, res) => {
    const c = new URL(req.url, redirect).searchParams.get('code');
    res.end(c ? 'Pronto, pode fechar esta aba.' : 'Sem código.');
    if (c) ok(c);
  }));
  servidor.close();
  const r = await pedir('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({code, client_id: e.YT_CLIENT_ID, client_secret: e.YT_CLIENT_SECRET, redirect_uri: redirect, grant_type: 'authorization_code'}),
  });
  guardar({YT_REFRESH_TOKEN: r.refresh_token});
  console.log('YouTube conectado.');
}

async function enviar(pasta) {
  const e = env();
  const ep = episodio(pasta);
  if (ep.ids.youtube) throw new Error(`Já enviado: https://youtu.be/${ep.ids.youtube}`);
  const auth = await tokenYoutube(e);
  const meta = {
    snippet: {title: ep.t.titulo, description: ep.t.youtube, tags: ep.t.tags, categoryId: '1', defaultLanguage: 'pt-BR', defaultAudioLanguage: 'pt-BR'},
    status: {privacyStatus: 'private', selfDeclaredMadeForKids: false},
  };
  const inicio = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
    method: 'POST', headers: {...auth, 'Content-Type': 'application/json'}, body: JSON.stringify(meta),
  });
  if (!inicio.ok) throw new Error(`YouTube recusou: ${await inicio.text()}`);
  const {id} = await pedir(inicio.headers.get('location'), {method: 'PUT', headers: {...auth, 'Content-Type': 'video/mp4'}, body: await openAsBlob(ep.video)});
  ep.salvar({...ep.ids, youtube: id});
  await pedir(`https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${id}`, {
    method: 'POST', headers: {...auth, 'Content-Type': 'image/jpeg'}, body: await openAsBlob(ep.miniatura),
  }).catch((err) => console.warn('Miniatura não subiu (o canal precisa estar verificado por telefone):', err.message));
  console.log(`No YouTube como PRIVADO: https://studio.youtube.com/video/${id}/edit`);
}

// ---------- Meta (Facebook + Instagram) ----------
async function loginMeta() {
  const e = env();
  const longo = await pedir(`${GRAPH}/oauth/access_token?` + new URLSearchParams({
    grant_type: 'fb_exchange_token', client_id: e.META_APP_ID, client_secret: e.META_APP_SECRET, fb_exchange_token: e.META_USER_TOKEN,
  }));
  const {data} = await pedir(`${GRAPH}/me/accounts?fields=id,name,access_token,instagram_business_account&access_token=${longo.access_token}`);
  const pagina = data.find((p) => !e.META_PAGE_NAME || p.name === e.META_PAGE_NAME);
  if (!pagina) throw new Error(`Página não achada. Páginas: ${data.map((p) => p.name).join(', ')}`);
  if (!pagina.instagram_business_account) throw new Error(`A página "${pagina.name}" não tem Instagram profissional ligado.`);
  // Token de página tirado de token de usuário longo não expira.
  guardar({META_PAGE_ID: pagina.id, META_PAGE_TOKEN: pagina.access_token, IG_USER_ID: pagina.instagram_business_account.id, META_USER_TOKEN: null});
  console.log(`Meta conectada: página "${pagina.name}" e o Instagram dela.`);
}

async function reel(e, ep, legenda) {
  const tk = {Authorization: `OAuth ${e.META_PAGE_TOKEN}`};
  const c = await pedir(`${GRAPH}/${e.IG_USER_ID}/media`, {
    method: 'POST', headers: tk, body: new URLSearchParams({media_type: 'REELS', upload_type: 'resumable', caption: legenda, share_to_feed: 'true'}),
  });
  const blob = await openAsBlob(ep.video);
  await pedir(c.uri, {method: 'POST', headers: {...tk, offset: '0', file_size: String(blob.size)}, body: blob});
  for (let i = 0; ; i++) {
    const {status_code} = await pedir(`${GRAPH}/${c.id}?fields=status_code`, {headers: tk});
    if (status_code === 'FINISHED') break;
    if (status_code === 'ERROR' || i > 60) throw new Error(`Instagram não processou o vídeo (${status_code})`);
    await new Promise((ok) => setTimeout(ok, 10_000));
  }
  return (await pedir(`${GRAPH}/${e.IG_USER_ID}/media_publish`, {method: 'POST', headers: tk, body: new URLSearchParams({creation_id: c.id})})).id;
}

async function publicar(pasta) {
  const e = env();
  const ep = episodio(pasta);
  const {youtube} = ep.ids;
  if (!youtube) throw new Error('Rode "enviar" antes e confira o vídeo privado no YouTube.');
  const link = `https://youtu.be/${youtube}`;

  if (!ep.ids.youtubePublico) {
    const auth = await tokenYoutube(e);
    const {items: [v]} = await pedir(`https://www.googleapis.com/youtube/v3/videos?part=status&id=${youtube}`, {headers: auth});
    await pedir('https://www.googleapis.com/youtube/v3/videos?part=status', {
      method: 'PUT', headers: {...auth, 'Content-Type': 'application/json'},
      body: JSON.stringify({id: youtube, status: {...v.status, privacyStatus: 'public'}}),
    });
    ep.salvar((ep.ids = {...ep.ids, youtubePublico: true}));
    console.log('YouTube público:', link);
  }

  if (!ep.ids.facebook) {
    const form = new FormData();
    form.set('access_token', e.META_PAGE_TOKEN);
    form.set('title', ep.t.titulo);
    form.set('description', ep.t.facebook);
    form.set('source', await openAsBlob(ep.video), 'video.mp4');
    form.set('thumb', await openAsBlob(ep.miniatura), 'miniatura.jpg');
    const {id} = await pedir(`https://graph-video.facebook.com/v23.0/${e.META_PAGE_ID}/videos`, {method: 'POST', body: form});
    // Link no 1º comentário, não na legenda (link na legenda tende a reduzir o alcance).
    await pedir(`${GRAPH}/${id}/comments`, {method: 'POST', body: new URLSearchParams({access_token: e.META_PAGE_TOKEN, message: `Episódio também no YouTube: ${link}`})})
      .catch((err) => console.warn('Comentário com o link não saiu; faça à mão:', err.message));
    ep.salvar((ep.ids = {...ep.ids, facebook: id}));
    console.log('Facebook publicado:', `https://www.facebook.com/${id}`);
  }

  if (!ep.ids.instagram) {
    const id = await reel(e, ep, ep.t.instagram);
    ep.salvar((ep.ids = {...ep.ids, instagram: id}));
    console.log('Instagram publicado (Reel):', id);
  }
}

if (import.meta.main) {
  const [cmd, pasta] = process.argv.slice(2);
  const acoes = {'login-youtube': loginYoutube, 'login-meta': loginMeta, enviar, publicar};
  if (!acoes[cmd] || (['enviar', 'publicar'].includes(cmd) && !pasta)) throw new Error('Uso: node tools/publicar.mjs login-youtube | login-meta | enviar "<pasta>" | publicar "<pasta>"');
  await acoes[cmd](pasta);
}
