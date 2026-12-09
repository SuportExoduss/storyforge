import {Config} from '@remotion/cli/config';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';

// Temporários de renderização ficam dentro do projeto.
const tmp = resolve('cache/tmp');
mkdirSync(tmp, {recursive: true});
process.env.TEMP = process.env.TMP = tmp;

Config.setChromiumOpenGlRenderer('angle'); // usa a GPU integrada
