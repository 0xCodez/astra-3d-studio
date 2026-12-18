// The four emblems are drawn here in full. No game asset or font is needed.
// Values below the metallic threshold also encode a woven damask ground.
import { DataTexture, RedFormat, LinearFilter, LinearMipmapLinearFilter } from 'three';
import { TAU } from './tokens.js';

export const CUT = { width: 512, height: 1024, shoulder: 807, tip: 1013, samples: 2 };
const { width: WIDTH, height: HEIGHT, shoulder: HEM, tip: TIP, samples: scale } = CUT;

// One filtered monochrome jacquard mask per house. Fine threads, double
// couching, folded hems and a raised double-sided crest survive mip reduction.
export function makePattern(house) {
  const canvas=document.createElement('canvas');
  // Work in the original design coordinates, rasterise at double the
  // linear resolution for the close lens. The GPU only needs one channel.
  canvas.width=WIDTH*scale;
  canvas.height=HEIGHT*scale;
  const g=canvas.getContext('2d',{willReadFrequently:true});
  g.scale(scale, scale);
  const ink=x=>'rgb('+x+' '+x+' '+x+')';
  function path(d,weight=0,glow=255) {
    const shape=new Path2D(d);
    if(weight){g.lineWidth=weight;g.strokeStyle=ink(glow);g.stroke(shape)}
    else {g.fillStyle=ink(glow);g.fill(shape)}
  }
  const ring=(r,width,shade=255)=>{
    g.strokeStyle=ink(shade);g.lineWidth=width;g.beginPath();g.arc(0,0,r,0,TAU);g.stroke();
  };
  const repeat=(count,fn)=>{
    g.save();for(let i=0;i<count;i++){fn(i);g.rotate(TAU/count)}g.restore();
  };
  g.lineWidth=2;g.lineCap='round';g.lineJoin='round';
  g.fillStyle=ink(17);g.fillRect(0,0,WIDTH,HEIGHT);
  // Tonal lozenges woven into the ground. They sit behind the braiding.
  for(let row=0;row<17;row++)for(let col=0;col<8;col++){
    const x=col*76+(row%2)*38-10,y=71+row*58;
    path('M'+x+' '+y+'l35 54 -35 54 -35 -54Z',2.8,36);
    path('M'+x+' '+(y+35)+'l5 15 10 4 -10 4 -5 15 -5 -15 -10 -4 10 -4Z',0,40);
  }
  for(const [x,weight,shade] of [[7,14,168],[20,3,237],[37,7,225],[47,2,203]]) {
    const top=x+13,side=HEM-x*.48,tip=TIP-x*1.25;
    path('M'+x+' '+top+'H'+(WIDTH-x)+'V'+side+'L256 '+tip+' '+x+' '+side+'Z',weight,shade);
  }
  for(const mirror of [-1,1]){
    g.save();g.translate(mirror<0?512:0,0);g.scale(mirror,1);
    for(let y=63;y<797;y+=31)path('M28 '+y+'l5 10 -5 10 -5 -10Z',0,222);
    path('M57 62H217Q160 70 139 116Q135 86 101 92Q76 99 72 155Z',0,207);
    path('M70 174Q118 103 148 162Q121 148 102 178Q84 211 73 242Q74 173 116 166',4,233);
    path('M72 660Q87 790 214 845Q100 814 72 773ZM59 750L61 779 148 850 126 817Z',0,213);
    g.restore();
  }
  g.save();g.translate(256,449);
  path('M0 -344L14 -268 67 -221 0 -241 -67 -221 -14 -268ZM0 386L-18 299 -71 241 0 263 71 241 18 299Z');
  path('M0 -275L180 0 0 292 -180 0Z',7,211);
  path('M0 -247L165 0 0 263 -165 0Z',3,255);
  ring(151,5);ring(137,4,186);
  // Interrupted couching on the inner ring and a second line on the hem.
  repeat(96,()=>path('M-2.6 -130L2.6 -130',1.75,205));
  repeat(16,()=>path('M0 -155l3 -4 -3 -4 -3 4Z',0,206));
  repeat(48,()=>path('M0 -141L0 -146',2.9));
  if(house===0) {
    // Polaris and its compass rose.
    repeat(8,i=>{const length=i%2?83:126;
      path('M0 -'+length+'L24 -26 0 -15 -24 -26Z');
      path('M0 -'+(length-18)+'L14 -31 0 -23Z',0,131)});
    ring(29,5);ring(12,12);
  } else if(house===1) {
    // Two outstretched wings meet at a polished sun.
    for(const side of [-1,1]){
      g.save();g.scale(side,1);
      path('M3 -29Q48 -64 116 -59L86 -33Q45 -36 16 -11ZM19 -4Q58 -29 117 -22L95 0Q52 -6 26 13ZM21 18Q58 6 95 10L76 29Q47 26 21 40ZM15 45L63 39 41 60 11 66Z');g.restore();
    }
    ring(11,16);path('M0 111L-10 63 0 23 10 63Z');
    g.translate(0,-82);ring(15,11);
  } else if(house===2) {
    // Meridian sun disc with alternating long and short rays.
    repeat(16,i=>path(i%2?'M-7 -66L0 -93 7 -66Z':'M-11 -67L0 -126 11 -67Z'));
    ring(53,12);ring(38,3);ring(13,22);
  } else {
    // A stepped viaduct and its reflection.
    path('M-109 32V8A109 109 0 0 1 109 8V32H91V7A91 91 0 0 0 -91 7V32ZM-75 32V7A75 75 0 0 1 75 7V32H62V7A62 62 0 0 0 -62 7V32Z');
    path('M0 -45L23 10 0 32 -23 10ZM-104 44H104L88 58H-88ZM-78 72H78L62 84H-62ZM-45 96H45L0 115Z');
  }
  g.restore();
  path('M224 883L256 847 288 883 256 925Z',6);
  path('M240 883L256 863 272 883 256 903Z');
  g.setLineDash([3.5,2.5]);
  path('M13 26H499V800L256 998 13 800Z',1.4,122);
  path('M43 57H469V786L256 958 43 786Z',1.25,178);
  const rgba=g.getImageData(0,0,canvas.width,canvas.height).data;
  const bytes=new Uint8Array(canvas.width*canvas.height);
  for(let i=0;i<bytes.length;i++)bytes[i]=rgba[4*i];
  const image=new DataTexture(bytes,canvas.width,canvas.height,RedFormat);
  image.anisotropy=8;image.generateMipmaps=true;image.magFilter=LinearFilter;
  image.minFilter=LinearMipmapLinearFilter;image.needsUpdate=true;
  return image;
}

