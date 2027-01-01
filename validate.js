const el=id=>document.getElementById(id);
let found,turn=0;
const sampleCsv='Title,URL handle,SKU,Price,Option1 name,Option1 value,Status\nLinen apron,linen-apron,001,25.90,Title,Default Title,draft\nClay mug,clay mug,002,"14,00",Title,Default Title,draft\nTea towel,tea-towel,003,9.00,Title,Default Title,live\nTray,tray,003,12.00,Title,Default Title,';
function wipe(){turn++;found=null;el('out').hidden=el('save').hidden=el('reset').hidden=el('help').hidden=true;el('out').replaceChildren();el('err').textContent='';el('file').value=''}
function show(input){
 found=shopify(input);const n=l=>found.filter(x=>x.level===l).length,box=el('out');
 const head=document.createElement('h3');head.textContent=input.data.length+' records · '+n('Error')+' errors · '+n('Warning')+' warnings';box.append(head);
 if(found.length){const t=document.createElement('table');
 for(const row of [['Record','Level','Column','What to check'],...[...found].sort((a,b)=>'EWN'.indexOf(a.level[0])-'EWN'.indexOf(b.level[0])).slice(0,40).map(x=>[x.record,x.level,x.field,x.message])]){const tr=t.insertRow();if(row[1]==='Error')tr.className='warn';for(const c of row)tr.insertCell().textContent=String(c)}
 box.append(t);if(found.length>40)box.append('First 40 findings shown. The download has all '+found.length+'.')
 }else box.append('No problems found by these checks.');
 box.hidden=el('reset').hidden=false;el('save').hidden=!found.length;el('help').hidden=!found.some(x=>x.level==='Error')
}
async function open(f){wipe();const t=turn;try{const v=f?await readCsv(f):parseCsv(sampleCsv);if(t===turn)show(v)}catch(e){if(t===turn)el('err').textContent=e.message}}
el('file').onchange=e=>open(e.target.files[0]);el('sample').onclick=()=>open();el('reset').onclick=wipe;
el('save').onclick=()=>download('shopify-csv-report.csv',csv([['Record','Level','Column','What to check'],...found.map(x=>[x.record,x.level,x.field,x.message].map(v=>unsafe(String(v))?"'"+v:v))]));
el('checker').ondragover=e=>e.preventDefault();el('checker').ondrop=e=>{e.preventDefault();if(e.dataTransfer.files.length)open(e.dataTransfer.files[0])};
