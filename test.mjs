import assert from 'node:assert';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const at = name => new URL(name, import.meta.url);
const box = vm.createContext({TextDecoder});
for (const f of ['core.js', 'shopify.js']) vm.runInContext(readFileSync(at(f), 'utf8'), box);
const check = text => box.shopify(box.parseCsv(text));
const head = 'Title,URL handle,SKU,Price,Option1 name,Option1 value,Status\n';
const has = (out, level, field) => out.some(x => x.level === level && x.field === field);

assert.equal(check(head + 'Mug,mug,001,14.00,Title,Default Title,draft').length, 0);
assert(has(check(head + 'Mug,mug,001,"14,00",Title,Default Title,draft'), 'Error', 'Price'));
assert(has(check(head + 'Mug,mug,001,14.00,Title,Default Title,live'), 'Error', 'Status'));
assert(has(check(head + 'Mug,clay mug,001,14.00,Title,Default Title,draft'), 'Error', 'URL handle'));
assert(has(check(head + 'Mug,mug,001,14.00,Size,S,draft\n,mug,002,14.00,Size,S,'), 'Error', 'Option1 value'));
assert(has(check(head + 'Mug,mug,001,14.00,Title,Default Title,draft\nCup,cup,001,9.00,Title,Default Title,draft'), 'Warning', 'SKU'));
assert(has(check('title,URL handle\nMug,mug'), 'Error', 'title'));
console.log('PASS');
