// A short, local PDF for readers that cannot follow a Markdown file to adjacent images.
// Playwright is optional until --pdf is requested. Links are credited but never fetched.
import { launchOptions } from '../capture-browser.mjs';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

function safe(value) {
  return String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}

const style = `
  @page {size: 1080px 798px; margin:0}
  * {box-sizing:border-box}
  body {margin:0;font:18px/1.31 Arial,Helvetica,sans-serif;color:#112a2c;
    print-color-adjust:exact;-webkit-print-color-adjust:exact}
  article {width:1080px;height:797px;background:#f8f6ee;padding:32px 48px;break-after:page;
    display:grid;grid-template-rows:38px 62px 340px auto 35px;row-gap:12px}
  article:last-child {break-after:auto}
  header,footer,.label {font:700 14px/1.22 Arial,Helvetica,sans-serif;letter-spacing:.04em}
  header,footer {display:flex;justify-content:space-between;align-items:flex-start;gap:16px}
  header {border-bottom:1px solid #b8c6bd;padding-top:3px}
  header b::before {content:'';display:inline-block;width:12px;height:12px;background:#b83415;margin-right:12px}
  header span,footer span {color:#4b645e}
  h1 {font-size:43px;line-height:1.16;letter-spacing:-.047em;margin:auto 0 0}
  section {display:grid;grid-template-columns:1fr 1fr;gap:8px 30px;align-content:center}
  .label {font-size:13px;color:#a2391a;display:block;margin-bottom:4px;text-transform:uppercase}
  p {margin:0;font-size:17.5px;line-height:1.23;letter-spacing:-.009em}
  figure {display:grid;margin:0;gap:10px;grid-template-columns:1fr 1fr;
    grid-template-rows:100%;height:340px}
  figure.three {grid-template-columns:minmax(0,2fr) minmax(0,1fr);grid-template-rows:165px 165px}
  figure.three div:first-child{grid-row:1/3}
  figure div {position:relative;background:#e5e9e2;min-width:0;min-height:0}
  figure b {position:absolute;left:9px;top:9px;font-size:12px;background:#112a2c;color:#fff;
    padding:4px 9px;letter-spacing:.02em}
  img {width:100%;height:100%;object-fit:contain;display:block}
  footer {border-top:1px solid #bec8bf;padding-top:13px;align-items:baseline;letter-spacing:0;font-size:14px}
  footer div {flex:none;display:flex;gap:15px}
  a {color:#075e52;text-decoration:none}
  .cover {background:#0e282a;color:#f8f6ee;grid-template-rows:38px 64px 325px auto 35px}
  .cover header span,.cover footer span,.cover a,.cover .label {color:#c6dfbd}
  .cover h1 {font-size:56px}
  .hero {position:relative;display:grid;grid-template-columns:1.08fr 1fr;gap:22px}
  .hero img {object-fit:contain;object-position:center;min-height:0}
  .hero blockquote {margin:0;padding:20px 12px 20px 10px;align-self:center;font-size:26px;line-height:1.24;
    letter-spacing:-.02em;white-space:pre-line;overflow-wrap:anywhere}
  .cover p {font-size:17px}
  .cover section {gap:18px 30px}
  .cover .label {margin-bottom:7px}
`;

const home = 'https://github.com/0xCodez/astra-3d-studio/blob/main/studio/atlas/';
const block = (label, text) => '<p><span class="label">' + safe(label) + '</span>' + safe(text) + '</p>';
const link = (label, url) => '<a href="'+safe(url)+'">'+safe(label)+' ↗</a>';
const imageTag = (library, file) => {
  if (!/^frames\/[a-z0-9-]+\.jpg$/.test(file)) throw Error('Invalid JPEG in catalogue');
  return '<img alt="'+safe(file)+'" src="data:image/jpeg;base64,' + readFileSync(join(library,file)).toString('base64') + '">';
};

function documentHtml(library, chosen, brief, caption) {
  const n = chosen.length+1;
  const header = (k,source) => '<header><b>ASTRA 3D STUDIO</b><span>'+safe(source)+'</span><b>'+String(k).padStart(2,'0')+' / '+String(n).padStart(2,'0')+'</b></header>';
  const intro = brief || chosen.map(c=>c.title).join(' · ');
  const cover = '<article class="cover">' + header(1,'SHOT BRIEF') +
    '<h1>One scene, '+chosen.length+(chosen.length===1?' study':' studies')+'</h1>' +
    '<div class="hero">'+ imageTag(library,chosen[0].assets[0]) +
    '<blockquote><span class="label">'+(brief?'Your scene':'Study selection')+'</span>'+safe(intro)+'</blockquote></div>' +
    '<section>' + block('01 / Direct','Keep the requested framing and style. Identify the key action and one detail that establishes scale. Use the following images as studies.') +
    block('02 / Research','Open a real wide view, construction detail and movement when permitted. Separate direct observations from assumptions. Preserve privacy.') +
    block('03 / Build','Use code and 3D geometry. Test the silhouette, supporting contacts and material responses before polish. Keep source photographs out of the scene.') +
    block('04 / Check','Verify form, world and motion with sound. Review a crop and real-time playback. Report what you measured, saw and could not verify.') +
    '</section><footer><span>Respect user constraints. Get permission before spending or publishing.</span>' +
    link('Full production guide','https://github.com/0xCodez/astra-3d-studio/blob/main/START_HERE.md')+'</footer></article>';
  const pages = chosen.map((c,i)=>{
    const images = c.assets.filter(p=>p.endsWith('.jpg'));
    const extras = c.assets.filter(p=>!p.endsWith('.jpg')).map(p=>link(p.endsWith('.glb')?'Model':'Clip',home+p+'?raw=true'));
    const labels = images.map(f=>'<div>'+imageTag(library,f)+'<b>'+safe(caption(f))+'</b></div>').join('');
    return '<article>'+header(i+2,c.work+'  /  '+c.shot)+'<h1>'+safe(c.title)+'</h1>' +
      '<figure class="'+(images.length===3?'three':'two')+'">'+labels+'</figure>' +
      '<section>'+block('Compare',c.compare)+block('Build',c.build)+block('Look closely',c.observe)+block('Check',c.reject)+'</section>' +
      '<footer><span>'+safe(c.search)+'</span><div>'+link('Source',c.references[0].url)+extras.join('')+
      link('Notes',home+'README.md#'+c.id)+'</div></footer></article>';
  });
  return '<!doctype html><meta charset="utf-8"><title>Astra 3D Studio / Shot studies</title><style>'+style+'</style>'+cover+pages.join('');
}

export async function printStudy(library, chosen, brief, caption) {
  const { chromium } = await import('playwright').catch(()=>{ throw Error('Run npm ci and npx playwright install chromium for --pdf'); });
  const html = documentHtml(library, chosen, brief, caption);
  const browser = await chromium.launch(launchOptions());
  try {
    const page = await browser.newPage({ viewport:{width:1080,height:798}, offline:true });
    await page.route(/^https?:/, route=>route.abort());
    await page.emulateMedia({media:'print'});
    await page.setContent(html);
    await page.evaluate(async()=>{
      await document.fonts.ready;
      await Promise.all([...document.images].map(img=>img.decode()));
      const fit = (query,max,initial,minimum)=>{
        for (const node of document.querySelectorAll(query)) {
          let size=initial;
          while (node.getBoundingClientRect().height>max && size>minimum) {
            size -= .5;
            node.style.fontSize=size+'px';
          }
          if (node.getBoundingClientRect().height>max) throw Error('Too much text to fit the study. Try a shorter brief or fewer IDs.');
        }
      };
      fit('blockquote',320,26,13);
      for (const node of document.querySelectorAll('section')) {
        const box=node.getBoundingClientRect();
        const limit=node.parentNode.getBoundingClientRect().top + 723;
        let size=17.5;
        while(node.getBoundingClientRect().bottom>limit && size>14){
          size-=.5;
          for (const p of node.children) p.style.fontSize=size+'px';
        }
        if (node.getBoundingClientRect().bottom>limit || box.width>985) throw Error('Study overflows a page');
      }
      for (const node of document.querySelectorAll('article,footer,header,h1,figure,blockquote')) {
        if (node.scrollWidth>node.clientWidth+1 || node.scrollHeight>node.clientHeight+1) throw Error('Overflow in '+node.tagName);
      }
    });
    return await page.pdf({ printBackground:true, preferCSSPageSize:true, tagged:true });
  } finally { await browser.close(); }
}
