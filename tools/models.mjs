// Package the editable inspection tool as one local HTML file, with its four
// explicitly named assets. No listening socket, external imports or network access.
import { build } from 'vite';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { resolve, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const studio = fileURLToPath(new URL('../',import.meta.url));
const root = join(studio,'examples','inspection');

async function main(args) {
  const usage = 'npm run models [-- name]   →   renders/studies/<name>.html';
  if (args[0] === '--help') return console.log(usage);
  const name = args[0] ?? 'models';
  if (args.length > 1 || !/^[a-z0-9][a-z0-9-]{0,59}$/.test(name)) throw Error(usage);
  const out = join(studio,'renders','studies',name+'.html');
  if (existsSync(out)) throw Error('Choose a fresh output name. ' + usage);
  const result = await build({
    root, configFile:false, envDir:false, publicDir:false, logLevel:'warn',
    build:{
      write:false, sourcemap:false, minify:true, reportCompressedSize:false,
      lib:{ entry: resolve(root,'main.js'), name:'AstraModelStudy', formats:['iife'] },
    },
  });
  const chunks = [result].flat().flatMap(build => build.output);
  if (chunks.length !== 1 || chunks[0].type !== 'chunk') throw Error('Unexpected external files');
  const code = chunks[0].code;
  if ((code.match(/;base64,/g) || []).length < 4) throw Error('Missing embedded assets');
  const style = readFileSync(join(root,'style.css'),'utf8');
  const html = readFileSync(join(root,'index.html'),'utf8')
    .replace('<link rel="stylesheet" href="./style.css">', () => '<style>' + style + '</style>');
  const script = '<script type="module" src="./main.js"></script>';
  if (!html.includes(script)) throw Error('Model entry point missing');
  const threeLicense = readFileSync(join(studio,'node_modules','three','LICENSE'),'utf8');
  const body = '<!--\n'+threeLicense+'\n-->\n<script>\n'+code.replace(/<\/script/gi,'<\\/script')+'\n</script>';
  mkdirSync(dirname(out),{recursive:true});
  writeFileSync(out,html.replace(script,()=>body),{flag:'wx'});
  console.log('Open locally → ' + out);
}

main(process.argv.slice(2)).catch(error=>{console.error(error.message);process.exitCode=1;});
