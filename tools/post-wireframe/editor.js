// Browser adaptation of vamsipenmetsa/post-wireframe@b87ce92, src/PostGenerator.jsx.
'use strict';
const themes = [
    { id: 'light',    name: 'Light',    bg: '#ffffff',  fg: '#000000' },
    { id: 'warm',     name: 'Warm',     bg: '#fdf0e0',  fg: '#3d2b1f' },
    { id: 'dim',      name: 'Dim Blue', bg: '#192734',  fg: '#ffffff' },
    { id: 'dark',     name: 'Dark',     bg: '#000000',  fg: '#ffffff' },
    { id: 'blue',     name: 'Blue',     bg: '#0a66c2',  fg: '#ffffff' },
    { id: 'midnight', name: 'Midnight', bg: '#0d1117',  fg: '#e6edf3' },
    { id: 'ocean',    name: 'Ocean',    bg: '#0c2d48',  fg: '#e8f4fd' },
    { id: 'purple',   name: 'Purple',   bg: '#2d1b69',  fg: '#e9d5ff' },
  ];
const captureCanvas = async () => {
    if (!card) return null;
    const H2C_SCALE = 3;
    const imgSwaps = [];
    let canvas = null;
    try {
      for (const imgEl of card.querySelectorAll('.post-img, .avatar')) {
        const w = imgEl.offsetWidth || imgEl.clientWidth || 400;
        const h = imgEl.offsetHeight || imgEl.clientHeight || 400;
        if (!w || !h) continue;
        const natW = imgEl.naturalWidth || w;
        const natH = imgEl.naturalHeight || h;
        const cw = w * H2C_SCALE, ch = h * H2C_SCALE;
        const cvs = document.createElement('canvas');
        cvs.width = cw; cvs.height = ch;
        cvs.style.cssText = `width:${w}px;height:${h}px;display:block;`;
        const ctx = cvs.getContext('2d');
        // cover: scale to fill, center-crop (matches CSS object-fit:cover)
        const scale = Math.max(cw / natW, ch / natH);
        const dw = natW * scale, dh = natH * scale;
        ctx.drawImage(imgEl, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
        if (imgEl.parentElement) {
          imgEl.parentElement.replaceChild(cvs, imgEl);
          imgSwaps.push({ cvs, imgEl });
        }
      }
      canvas = await html2canvas(card, {
        scale: H2C_SCALE, backgroundColor: null, logging: false, allowTaint: false,
        width: 540, windowWidth: 1200, scrollX: 0, scrollY: 0,
        onclone(doc) {doc.getElementById('card').style.transform='none';},
      });
    } finally {
      for (const { cvs, imgEl } of imgSwaps)
        if (cvs.parentElement) cvs.parentElement.replaceChild(imgEl, cvs);
    }
    return canvas;
  };
const $ = id => document.getElementById(id);
const card = $('card');
const demo = '**One résumé line.**\n**Can you defend it?**\n\n“Improved reporting with AI.”\n\nMy follow-up question:\n_What did you catch that the AI missed?_';
const markers = /\*\*([^\n]+?)\*\*|(?<![\w])_([^\n]+?)_(?![\w])|\+\+([^\n]+?)\+\+|~~([^\n]+?)~~/g;
let selected=themes[2], avatar='', images=[], busy=false, started=false;
function format(text) {
  const out=document.createDocumentFragment(); let cursor=0;
  for(const m of text.matchAll(markers)) {
    out.append(text.slice(cursor,m.index));
    const i=m.slice(1).findIndex(x=>x!==undefined);
    const node=document.createElement(['strong','em','u','s'][i]);
    node.textContent=m[i+1]; out.append(node); cursor=m.index+m[0].length;
  }
  out.append(text.slice(cursor));return out;
}
function scalePreview(){
  const ratio=Math.min(1,$('view').clientWidth/540);
  card.style.transform=`scale(${ratio})`;
  $('view').style.height=Math.ceil(card.offsetHeight*ratio)+'px';
}
const photo=(src,cls)=>{
  const img=new Image();img.alt='';img.className=cls;img.onload=scalePreview;img.src=src;return img;
};
function draw(){
  const author=$('fullName').value.trim(), handle=$('handle').value.trim(), text=$('text').value;
  const example=!started;
  $('author').textContent=example?'Vamsi Penmetsa':author||'Your name';
  $('role').textContent=example?'@vamsipenmetsa':handle;
  const src=example?'/assets/img/vamsi-penmetsa-avatar-192.webp':avatar;
  $('badge').replaceChildren(src ? photo(src,'avatar') : author.split(/\s+/).slice(0,2).map(x=>Array.from(x)[0]).join('').toUpperCase()||'?');
  $('badge').style.background=selected.fg;$('badge').style.color=selected.bg;
  $('length').textContent=text.length+' / 900';
  $('bodyText').replaceChildren(format(example?demo:text.trim()||'Your words will appear here.'));
  $('bodyText').style.fontFamily=$('face').value;$('bodyText').style.fontSize=$('size').value+'px';
  $('by').hidden=!$('credit').checked;
  card.style.backgroundColor=selected.bg;card.style.color=selected.fg;
  $('media').className='post-images-grid '+(images.length===2?'dual':'single');
  $('media').replaceChildren(...images.map(src=>photo(src,'post-img')));
  $('attachments').replaceChildren(...images.map((src,i)=>{
    const b=document.createElement('button');b.append(photo(src,'thumb'),`Remove ${i+1} ×`);
    b.onclick=()=>{images.splice(i,1);draw()};return b;
  }));
  $('attachBtn').disabled=images.length===2;$('avatarHint').hidden=!!avatar;
  $('removeProfile').hidden=!avatar;$('profileBtn').textContent=avatar?'Change photo':'Add profile photo';
  for(const b of $('swatches').children)b.setAttribute('aria-pressed',String(b.dataset.id===selected.id));
  $('mode').textContent=example?'Demo · Vamsi Penmetsa':'Your card';
  $('msg').textContent='';scalePreview();ready();
}
function ready(){
  const issue= !started?'Enter your name and write a post to replace the demo.':!$('fullName').value.trim()?'Enter your name to export.':!$('text').value.trim()?'Write your post to export.':card.offsetHeight>2000?'Shorten your text or reduce the type size to export.':'';
  $('download').disabled=$('copy').disabled=busy||!!issue;
  $('tip').textContent=issue||`PNG · 1620 × ${card.offsetHeight*3} px`;
}
for (const t of themes){
  const b=document.createElement('button');b.dataset.id=t.id;b.textContent=t.name;
  b.style.background=t.bg;b.style.color=t.fg;b.onclick=()=>{selected=t;draw()};$('swatches').append(b);
}
for (const k of ['fullName','handle','text']) $(k).oninput=()=>{started=true;draw()};
for (const k of ['credit','face','size']) $(k).onchange=draw;
$('format').onclick=e=>{
  const button=e.target.closest('button');if(!button)return;
  const t=$('text'),a=t.selectionStart,b=t.selectionEnd,mark=button.dataset.key||'';
  if(a===b&&mark){$('msg').textContent='Select the words you want to format first.';t.focus();return}
  const all=a===b, str=all?t.value:t.value.slice(a,b);
  const next=mark?mark+str+mark:str.replace(markers,(_,s1,s2,s3,s4)=>s1||s2||s3||s4);
  if(next.length+t.value.length-str.length>900){$('msg').textContent='Shorten your post before formatting.';return}
  t.setRangeText(next,all?0:a,all?t.value.length:b,'end');t.focus();started=true;draw();
};
function lock(on){busy=on;$('controls').disabled=on;ready()}
async function take(files,profile=false){
  if(busy||!files.length)return;
  if(!profile&&files.length+images.length>2){$('msg').textContent='Choose up to two images.';return}
  lock(true);
  try{
    const added=[];
    for(const file of files){
      if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8*1024*1024)throw Error();
      const url=URL.createObjectURL(file);
      try{
        const img=new Image();img.src=url;await img.decode();
        if(img.naturalWidth*img.naturalHeight>26000000)throw Error();
        const scale=Math.min(1,(profile?640:1800)/Math.max(img.naturalWidth,img.naturalHeight));
        const c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.naturalWidth*scale));c.height=Math.max(1,Math.round(img.naturalHeight*scale));
        c.getContext('2d').drawImage(img,0,0,c.width,c.height);added.push(c.toDataURL('image/png'));
      }finally{URL.revokeObjectURL(url)}
    }
    if(profile)avatar=added[0];else images.push(...added);started=true;draw();
  }catch{$('msg').textContent='Choose a valid JPG, PNG or WebP up to 8 MB and 26 megapixels.'}
  finally{lock(false)}
}
for(const key of ['profile','attach']){
  $(key+'Btn').onclick=()=>$(key).click();
  $(key).onchange=e=>{take(Array.from(e.target.files),key==='profile');e.target.value=''};
}
$('removeProfile').onclick=()=>{avatar='';draw()};
$('text').onpaste=e=>{if(e.clipboardData.files.length){e.preventDefault();take(Array.from(e.clipboardData.files))}};
$('text').ondragover=e=>e.preventDefault();$('text').ondrop=e=>{e.preventDefault();take(Array.from(e.dataTransfer.files))};
$('reset').onclick=()=>{
  if(started&&!confirm('Discard your current card and return to the demo?'))return;
  started=false;avatar='';images=[];selected=themes[2];$('credit').checked=true;
  for(const key of ['text','fullName','handle'])$(key).value='';$('face').selectedIndex=0;$('size').selectedIndex=1;draw();
};
async function save(copy){
  if(busy||$('download').disabled)return;
  lock(true);$('msg').textContent='Preparing your card…';
  try{
    await Promise.all(Array.from(card.querySelectorAll('img'),img=>img.decode()));
    const canvas=await captureCanvas();
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!blob)throw Error();
    if(copy){
      try{await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);$('msg').textContent='Image copied.';return}
      catch{$('msg').textContent='Clipboard unavailable. Download the PNG instead.';return}
    }
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`post-${selected.id}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);$('msg').textContent='PNG prepared.';
  }catch{$('msg').textContent='Could not export. Try a smaller image or shorter post.'}
  finally{lock(false);scalePreview()}
}
$('download').onclick=()=>save(false);$('copy').onclick=()=>save(true);
new ResizeObserver(()=>{scalePreview();ready()}).observe(card);
window.addEventListener('resize',scalePreview);draw();
