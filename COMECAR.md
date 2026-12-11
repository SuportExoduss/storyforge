# Começar: do zero ao primeiro vídeo

Para criar vídeos animados com a sua própria Claude, a partir deste molde. Para Windows (testado no Windows 11). Em Mac ou Linux, peça à Claude para adaptar os comandos; isso não foi testado.

Como fica no final:

```
storyforge (o molde, público)        seu repositório (privado)
motor, skill, guias, exemplo  ─────▶ o molde + as suas séries
                              ◀───── melhorias do motor, se você quiser
```

## 0. Tenha em mãos

- Plano pago da Claude (Pro, Max, Team ou Enterprise). O gratuito não inclui o Claude Code.
- Conta no [GitHub](https://github.com).
- Conta Google, para as vozes do Gemini. Se alguém for dividir o projeto Gemini com você, mande o e-mail dessa conta.
- Uns 5 GB livres.

## 1. Instale a Claude

1. Baixe o app para Windows: <https://claude.ai/claude-code/desktop-download?platform=win-x64>
2. Instale e entre com a sua conta.

## 2. Instale os programas

Abra o PowerShell (menu Iniciar, digite `powershell`) e rode um de cada vez:

```powershell
winget install --id Git.Git -e
```

```powershell
winget install --id GitHub.cli -e
```

```powershell
winget install --id OpenJS.NodeJS.24 -e
```

```powershell
winget install --id Python.Python.3.14 -e
```

Use o Node **24**: o pacote "Node LTS" já instala o 26, que não foi testado aqui.

Feche o PowerShell, abra de novo e confira (devem aparecer versões; a do Node começa em `v24`):

```powershell
git --version
```

```powershell
node --version
```

```powershell
py -3.14 --version
```

## 3. Copie o molde para o seu repositório

Escolha uma pasta fora do OneDrive. Entre no GitHub (GitHub.com, HTTPS, login pelo navegador):

```powershell
gh auth login
```

```powershell
gh auth setup-git
```

Diga ao Git quem você é. Para não expor o seu e-mail, use o endereço `...@users.noreply.github.com` que aparece em **Settings → Emails** no GitHub:

```powershell
git config --global user.name "Seu Nome"
```

```powershell
git config --global user.email "numero+usuario@users.noreply.github.com"
```

Baixe o molde:

```powershell
gh repo clone SuportExoduss/storyforge C:\StoryForge
```

```powershell
cd C:\StoryForge
```

Agora separe as coisas: o molde vira `molde` (só para receber atualizações) e o seu repositório privado vira `origin`. Troque `minha-serie` pelo nome que quiser:

```powershell
git remote rename origin molde
```

```powershell
git remote set-url --push molde nao-envie-para-o-molde
```

```powershell
gh repo create minha-serie --private --source . --remote origin
```

```powershell
git push -u origin main
```

O segundo comando é a trava para a sua série não ir parar no molde, que é público.

## 4. Abra o projeto na Claude

1. No app, clique na aba **Code**.
2. Abaixo da caixa de mensagem, no seletor de ambiente, escolha o item do grupo **Local**.
3. Ao lado, no seletor de pasta, clique em **Open folder…** e escolha `C:\StoryForge`.

Cole isto na conversa:

```text
Leia o COMECAR.md e faça comigo os passos 5 e 7 neste computador. Diga em uma frase o que cada comando faz e peça minha confirmação antes de instalar ou baixar qualquer coisa. Não peça nem mostre a minha chave do Gemini no chat: eu mesmo vou colocá-la no arquivo.
```

Ela vai pedir permissão antes de rodar comandos. É o esperado.

## 5. Instale o que o projeto usa

Dentro da pasta do projeto:

```powershell
npm install
```

```powershell
py -3.14 -m venv .venv
```

```powershell
.venv\Scripts\python -m pip install -r tools\requirements.txt
```

A voz local e gratuita (Kokoro), usada no exemplo e por quem ainda não tem chave do Gemini:

```powershell
.venv\Scripts\python -m pip install --no-deps --ignore-requires-python kokoro-onnx==0.6.1
```

```powershell
New-Item -ItemType Directory -Force assets\voices
```

Os dois arquivos do modelo vêm das publicações oficiais do `kokoro-onnx` (310 MB e 27 MB):

```powershell
curl.exe -L -o assets\voices\kokoro-v1.0.onnx https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
```

```powershell
curl.exe -L -o assets\voices\voices-v1.0.bin https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
```

## 6. Coloque a sua chave do Gemini (você, não a Claude)

O exemplo não precisa dela; as vozes finais dos seus vídeos, sim.

1. Abra <https://aistudio.google.com>.
2. Projeto dividido com você: **Dashboard → Projects → Import projects**, escolha o projeto e clique em **Import**. Sozinho: use o projeto que o AI Studio já cria.
3. Em **API Keys**, clique em **Create API key** nesse projeto e copie.
4. Na pasta do projeto, rode o comando abaixo, aceite criar o arquivo, cole `GEMINI_API_KEY=` seguido da chave e salve:

```powershell
notepad .env
```

A chave é como uma senha: não mande para ninguém nem cole no chat. O `.env` não vai para o GitHub. A cobrança e os limites são do projeto Gemini, somando todo mundo que usa.

Para publicar no YouTube, no Facebook e no Instagram pela Claude, as chaves das redes também vão no `.env`, colocadas por você. O passo a passo está em `docs/REDES.md`, seção 1. Pode ficar para quando o primeiro episódio estiver pronto.

## 7. Faça o vídeo de exemplo

Primeiro as conferências (não gastam voz do Gemini):

```powershell
npm run validate
```

```powershell
npm test
```

```powershell
.venv\Scripts\python -X utf8 tools\test_corte.py
```

```powershell
.venv\Scripts\python -X utf8 tools\test_tempos.py
```

Agora o vídeo. O primeiro comando gera voz, efeitos e legendas; o segundo desenha e monta:

```powershell
.venv\Scripts\python -I -X utf8 tools\build_audio.py projects\exemplo\ep01\script.py
```

```powershell
node tools\render.mjs projects\exemplo\ep01
```

Abra `output\exemplo-01.mp4`: são 32 segundos. Na primeira vez o render baixa o navegador que desenha os quadros e demora mais; se der tempo esgotado ao conectar nele, rode de novo.

## 8. Crie a sua série

Leia [`CRIAR-SERIES.md`](CRIAR-SERIES.md): as formas de partir (ideia mirabolante, jogo, anime, filme, livro), o que o motor mostra e o que juntar para uma série completa. Depois peça, escolhendo o seu ponto de partida:

```text
/criar-video Tive uma ideia: [conte do seu jeito]. Vamos ver se rende uma série.
```

```text
/criar-video Quero uma série a partir do jogo [nome], no formato de [teoria, paródia ou curiosidades]. Veja o que posso usar.
```

```text
/criar-video Quero comentar o anime/filme/livro [nome], começando por [qual trecho].
```

A Claude segue o processo do estúdio e para onde a decisão é sua: tema e direitos, roteiro, vozes e publicação. O processo está em `.claude\skills\criar-video\SKILL.md`.

## 9. No dia a dia

| Para | Peça à Claude |
|---|---|
| Guardar o trabalho | `Salve o meu trabalho e envie para o meu repositório.` |
| Receber novidades do motor | `Atualize o motor a partir do molde.` |
| Devolver uma melhoria | `Mande esta melhoria do motor para o molde.` |

Vídeos prontos (`output\`), vozes e o modelo não vão para o GitHub: guarde os seus vídeos em outro lugar também.

## Se der problema

| Sintoma | O que fazer |
|---|---|
| `git`, `gh`, `node` ou `py` "não é reconhecido" | Feche o PowerShell (ou o app) e abra de novo. |
| "a execução de scripts foi desabilitada" ao usar `npm` | Use `npm.cmd` no lugar de `npm`. |
| `node --version` mostra `v26` | Desinstale o Node e instale o pacote `OpenJS.NodeJS.24`. |
| `No module named 'kokoro_onnx'` ou arquivo do modelo não encontrado | Refaça o fim do passo 5. |
| `git push` responde que `nao-envie-para-o-molde` não existe | É a trava funcionando: envie com `git push origin main`. |
| Erro de cota diária do Gemini | São 10 pedidos de voz por dia no nível gratuito e 100 com faturamento no primeiro nível. Espere zerar (de madrugada) ou ative o faturamento. |
