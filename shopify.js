'use strict';
// Older column name -> current column name in Shopify's product CSV reference.
const renamed={'Handle':'URL handle','Body (HTML)':'Description','Published':'Published on online store','Variant SKU':'SKU','Variant Barcode':'Barcodes','Barcode':'Barcodes','Variant Price':'Price','Variant Compare At Price':'Compare-at price','Variant Taxable':'Charge tax','Variant Inventory Tracker':'Inventory tracker','Variant Inventory Qty':'Inventory quantity','Variant Inventory Policy':'Continue selling when out of stock','Variant Grams':'Weight value (grams)','Variant Weight Unit':'Weight unit for display','Variant Requires Shipping':'Requires shipping','Variant Fulfillment Service':'Fulfillment service','Image Src':'Product image URL','Image Position':'Image position','Image Alt Text':'Image alt text','Variant Image':'Variant image URL','Gift Card':'Gift card','SEO Title':'SEO title','SEO Description':'SEO description','Product Category':'Product category','Option1 Name':'Option1 name','Option1 Value':'Option1 value','Option2 Name':'Option2 name','Option2 Value':'Option2 value','Option3 Name':'Option3 name','Option3 Value':'Option3 value','Category':'Collection'};
const current=['Title','URL handle','Description','Vendor','Product category','Type','Tags','Collection','Published on online store','Status','SKU','Barcodes','Option1 name','Option1 value','Option1 LinkedTo','Option2 name','Option2 value','Option2 LinkedTo','Option3 name','Option3 value','Option3 LinkedTo','Price','Compare-at price','Cost per item','Charge tax','Inventory tracker','Inventory quantity','Continue selling when out of stock','Weight value (grams)','Weight unit for display','Requires shipping','Fulfillment service','Product image URL','Image position','Image alt text','Variant image URL','Gift card','SEO title','SEO description','Variant Barcodes','Option1 Linked To','Option2 Linked To','Option3 Linked To','Tax code'];
const extra=/^(Google Shopping \/ |Price \/ |Compare At Price \/ |Compare-at price \/ |Included \/ )|metafields\.|^Variant (Tax Code|Inventory)|^Unit Price |^Packed product /i;
function shopify({h,data}){
 const out=[],add=(level,record,field,message)=>out.push({level,record,field,message});
 const known=new Map([...current.map(x=>[x,x]),...Object.entries(renamed)]),lower=new Map([...known].map(([k,v])=>[k.toLowerCase(),[k,v]]));
 const at={};let old=0;
 h.forEach((name,i)=>{
 if(known.has(name)){const to=known.get(name);if(to!==name)old++;
 if(to in at)add('Error',1,name,'Two columns map to "'+to+'". Keep one.');else at[to]=i;return}
 const near=lower.get(name.toLowerCase());
 if(near){add('Error',1,name,'Header names are case-sensitive. Use "'+near[1]+'".');if(!(near[1] in at))at[near[1]]=i}
 else if(!extra.test(name))add('Warning',1,name,'Not a column in the Shopify product CSV reference. It may be ignored.')
 });
 if(old)add('Note',1,'',old+' older column name'+(old>1?'s':'')+' found. Shopify still accepts older names, but new exports use the current ones.');
 if(!('Title' in at))add('Error',1,'Title','Title is required for new products.');
 if(!('URL handle' in at))add('Warning',1,'URL handle','No handle column. Required for variants, extra images and updates.');
 if(!('Status' in at))add('Warning',1,'Status','No Status column. New products import as active.');
 if('SKU' in at&&!('Option1 name' in at&&'Option1 value' in at))add('Warning',1,'SKU','SKU is present without Option1 name and Option1 value. An update can replace existing variants.');
 if(!('Price' in at))add('Warning',1,'Price','No Price column. Shopify uses 0.00.');
 const get=(r,k)=>k in at?(r[at[k]]||'').trim():'',titles=new Map(),combos=new Map(),skus=new Map();
 data.forEach((r,i)=>{
 const n=i+2,handle=get(r,'URL handle'),title=get(r,'Title'),price=get(r,'Price'),cmp=get(r,'Compare-at price'),status=get(r,'Status'),pub=get(r,'Published on online store'),sku=get(r,'SKU');
 const first=!handle||!titles.has(handle);
 if(first&&'Title' in at&&!title)add('Error',n,'Title','The first row of a product needs a title.');
 if(handle){if(first)titles.set(handle,n);if(/[^\p{L}\p{N}_-]/u.test(handle))add('Error',n,'URL handle','Use letters, numbers and dashes only.')}
 if(first&&'Status' in at&&!/^(active|draft|archived)$/i.test(status))add('Error',n,'Status',status?'"'+status.slice(0,30)+'" is not active, draft or archived.':'Blank. When the column exists it needs a value.');
 if(pub&&!/^(true|false)$/i.test(pub))add('Error',n,'Published on online store','Use TRUE or FALSE.');
 for(const [k,v] of [['Price',price],['Compare-at price',cmp]])if(v&&!/^\d+(\.\d+)?$/.test(v))add('Error',n,k,'"'+v.slice(0,30)+'" is not a plain number like 12.90.');
 const o=[1,2,3].map(x=>get(r,'Option'+x+' value'));
 if(handle&&('Option1 value' in at)&&(o[0]||price||sku)){const key=JSON.stringify([handle,...o]);if(combos.has(key))add('Error',n,'Option1 value','Same handle and options as record '+combos.get(key)+'.');else combos.set(key,n)}
 if(sku){const key=sku.toLowerCase();if(skus.has(key))add('Warning',n,'SKU','Same SKU as record '+skus.get(key)+'.');else skus.set(key,n)}
 for(const k of ['Product image URL','Variant image URL']){const v=get(r,k);if(v&&!/^https?:\/\/\S+$/i.test(v))add('Error',n,k,'Use a public http or https image address.')}
 });
 return out
}
