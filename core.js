'use strict';
const demoCSV='Item code;Product name;Unit price;Brand\n001;Linen apron;25,90;Port\n002;Clay mug;14,00;Port\n002;Clay mug;16,00;Port\n003;Tea towel;9,00;Port\n003;Tea towel;9,00;Port\n004;Tray;TBD;Port\n005;Tea pot;31,00;Port';
function parseCsv(s,d){
 if(!s||s.includes('\0')||s.length>4000000)throw Error('Use UTF-8 CSV up to 4 MB.');
 s=s.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
 if(!d){
 const first=s.split('\n')[0].replace(/"(?:[^"]|"")*"/g,'');
 d=[',',';','\t'].sort((a,b)=>first.split(b).length-first.split(a).length)[0]
 }
 let data=[],r=[],v='',q=false,end=false;
 for(let i=0;i<=s.length;i++){
 let c=i===s.length?'\n':s[i];
 if(q){
 if(c==='"'){if(s[i+1]==='"'){v+='"';i++}else{q=false;end=true}}else v+=c;
 }else if(c===d||c==='\n'){
 if(r.length>=100)throw Error('Maximum 100 columns.');
 r.push(v);v='';end=false;
 if(c==='\n'){if(r.length>1||r[0]!=='')data.push(r);r=[]}
 }else if(c==='"'&&!v&&!end)q=true;
 else if(c==='"'||end)throw Error('Unexpected quote or text at record '+(data.length+1));
 else v+=c;
 if(data.length>10001)throw Error('Maximum 10,000 data records.');
 }
 if(q)throw Error('Unclosed quote.');
 if(data.length<2||data[0].length<2)throw Error('Include a header and data. Use comma, tab or semicolon.');
 let h=data.shift().map(x=>x.trim());
 if(h.some(x=>!x||unsafe(x))||new Set(h.map(x=>x.toLowerCase())).size!==h.length)throw Error('Use unique, non-empty, plain headers.');
 let bad=data.findIndex(x=>x.length!==h.length);
 if(bad>=0)throw Error('Column count mismatch at record '+(bad+2));
 return {h,data}
}
const unsafe=x=>/^[\s\uFEFF]*[=+@\-＝＋－＠]|[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(x);
function csv(rows){return rows.map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(',')).join('\n')+'\n'}
const keys=['SKU','Title','Price','Vendor'];
const aliases=[['sku','variant sku','item code','code','código','codigo','referência'],['title','product name','name','nome','produto','título','titulo'],['price','unit price','variant price','preço','preco','valor'],['vendor','brand','marca','fornecedor']];
function mapCols(h){return aliases.map(a=>{let m=h.map((x,i)=>a.includes(x.toLowerCase())?i:-1).filter(i=>i>=0);return m.length===1?m[0]:-1})}
function scan(input,m,decimal='.',only=false){
 let {h,data}=input,ids=m.filter(i=>i>=0);
 if(m[0]<0||(!only&&(m[1]<0||m[2]<0))||new Set(ids).size!==ids.length)throw Error('Select distinct source columns. SKU required. Shopify also needs title and price.');
 let groups=new Map(),rows=data.map((r,i)=>{
 let [sku,title,price,vendor]=m.map(j=>(r[j]||'').trim()),why=[];
 let key=sku.normalize('NFKC').toLowerCase();
 if(!sku)why.push('Missing SKU');
 if(r.some(unsafe))why.push('Possible formula or control character');
 if(!only){
 if(!/^[a-z0-9][a-z0-9_-]{0,79}$/i.test(sku))why.push('SKU outside supported format');
 if(!title||title.length>255||/[<>\n\t]/.test(title+vendor))why.push('Review title or vendor');
 if(!(decimal===','?/^\d{1,9}(,\d{1,2})?$/:/^\d{1,9}(\.\d{1,2})?$/).test(price)||Number(price.replace(',','.'))<=0)why.push('Check price and decimal mark');
 }
 let item={n:i+2,r,sku,title,price:price.replace(',','.'),vendor,why,key};
 if(key){if(!groups.has(key))groups.set(key,[]);groups.get(key).push(item)}
 return item
 });
 for(let g of groups.values())if(g.length>1){
 const first=JSON.stringify(g[0].r);
 if(g.some(x=>JSON.stringify(x.r)!==first))for(let x of g)x.why.push('Conflicting SKU or variant');
 else if(!g[0].why.length)for(let x of g.slice(1))x.dup=g[0].n
 }
 for(let x of rows)x.state=x.why.length?'Review':x.dup?'Repeat':'Keep';
 return rows
}
async function readCsv(f){
 if(!f||f.size>4000000)throw Error('Choose a CSV up to 4 MB.');
 let b=await f.arrayBuffer(),s;
 try{s=new TextDecoder('utf-8',{fatal:true}).decode(b)}catch{throw Error('Save the file as UTF-8 first.')}
 return parseCsv(s)
}
function download(name,body){
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body]));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function render(rows,el){
 let count=state=>rows.filter(x=>x.state===state).length;
 el.replaceChildren();
 let head=document.createElement('h3');head.textContent=rows.length+' rows · '+count('Keep')+' keep · '+count('Repeat')+' repeats · '+count('Review')+' review';el.append(head);
 let t=document.createElement('table');
 for(let row of [['Record','SKU','Result','Reason'],...rows.slice(0,12).map(x=>[x.n,x.sku,x.state,x.why.join(', ')||(x.dup?'Same as '+x.dup:'—')])]){
 let tr=t.insertRow();for(let cell of row)tr.insertCell().textContent=String(cell).slice(0,110)
 }el.append(t);
 if(rows.length>12)el.append('First 12 records shown.');
}
