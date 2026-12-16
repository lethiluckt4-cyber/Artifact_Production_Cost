const vm=require('vm'), fs=require('fs');
const ctx={CompressionStream, Blob, Response, console, TextEncoder, Date, Math, JSON, BigInt, Number, String, Object, Array, Set, Map, Uint8Array, Uint32Array, DataView, ArrayBuffer, isFinite, isNaN, parseFloat, parseInt, RegExp, Error, document:{}, window:{}, state:{settings:{}}};
vm.createContext(ctx);
const src=fs.readFileSync('/home/claude/vp/js/core/01-tien-ich.js','utf8');
// only need num + XW: extract those definitions
const pick=(name)=>{ const i=src.indexOf('const '+name+' ='); if(i<0) throw name; return i; };
let code=''; { const i=pick('num'); code+=src.slice(i, src.indexOf('\n', i))+'\n'; }
{ const i=pick('XW'); const j=src.indexOf('\n})();', i); code+=src.slice(i, j+6)+'\n'; }
vm.runInContext(code+';this.num=num;this.XW=XW;', ctx);
vm.runInContext(fs.readFileSync('/home/claude/vp/js/core/13-doi-chieu-san.js','utf8').replace(/^'use strict';/m,'')+';this.dcsKT=dcsKT;this.dcsDocLuyKeCu=dcsDocLuyKeCu;this.__ok=1;', ctx);
module.exports=ctx;
