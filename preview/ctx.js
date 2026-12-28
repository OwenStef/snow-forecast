// Test preview only: hands a page's requests, clock and storage to the test runner in the parent window.
(()=>{const id=JSON.parse(window.name||'{}').ctx;if(id==null)return;const C=parent.__pages[id],real=window.fetch.bind(window);window.__C=C;
if(C.context.time!=null){const D=window.Date,now=()=>C.context.time;window.Date=class extends D{constructor(...a){a.length?super(...a):super(now())}static now(){return now()}}}
for(const k of['toLocaleString','toLocaleDateString','toLocaleTimeString']){const f=Date.prototype[k];Date.prototype[k]=function(l,o){return f.call(this,l,{timeZone:'America/Los_Angeles',...o})}}
window.fetch=async(u,i={})=>{const url=new URL(u.url||u,location.href).href;if(i.signal?.aborted)throw new DOMException('aborted','AbortError');const p=C.request(url,i,()=>real(url,i));if(!i.signal)return p;return Promise.race([p,new Promise((_,no)=>i.signal.addEventListener('abort',()=>no(new DOMException('aborted','AbortError'))))])};
const src=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src'),want=new WeakMap;
Object.defineProperty(HTMLImageElement.prototype,'src',{configurable:true,get(){return want.get(this)??src.get.call(this)},set(v){const url=new URL(v,location.href);if(!/^http/.test(url.protocol)||url.origin===location.origin){want.delete(this);return src.set.call(this,v)}want.set(this,url.href);C.request(url.href,{},()=>Promise.reject()).then(r=>r.ok?r.blob():Promise.reject()).then(b=>src.set.call(this,URL.createObjectURL(b))).catch(()=>this.dispatchEvent(new Event('error')))}});
const sa=Element.prototype.setAttribute;HTMLImageElement.prototype.setAttribute=function(k,v){if(k==='src')this.src=v;else sa.call(this,k,v)};
let clip=C.context.clip;Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{C.context.clip=t},readText:async()=>C.context.clip??'',write:async a=>{const b=await a[0].getType('text/plain');C.context.clip=await b.text()}}});
try{Object.defineProperty(navigator,'share',{value:undefined,configurable:true})}catch{}
Object.defineProperty(navigator,'geolocation',{configurable:true,value:{getCurrentPosition:(ok,no)=>setTimeout(()=>C.context.at?ok({coords:C.context.at}):no?.({code:1,message:'denied'}),20)}});
addEventListener('error',e=>{if(e.message&&!/ResizeObserver/.test(e.message))C.error(e.error||Error(e.message))});addEventListener('unhandledrejection',e=>C.error(e.reason instanceof Object?e.reason:Error(String(e.reason))));
for(const[f,a]of C.context.init)(0,eval)('('+f+')')(a);
})();
