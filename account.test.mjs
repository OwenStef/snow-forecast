import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

// A stand-in for localStorage and for the two Google services.
const store=()=>{const m=new Map();return{get length(){return m.size},key:i=>[...m.keys()][i],getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}};
const server={users:{},docs:{}};
async function fetch(url,init={}){
 const ok=j=>({ok:true,status:200,json:async()=>j}),no=(status,message)=>({ok:false,status,json:async()=>({error:{message}})});
 const body=init.body&&JSON.parse(init.body);
 if(url.includes('accounts:signUp')){if(server.users[body.email])return no(400,'EMAIL_EXISTS');server.users[body.email]=body.password}
 if(url.includes('accounts:signInWithPassword')&&server.users[body.email]!==body.password)return no(400,'INVALID_LOGIN_CREDENTIALS');
 if(url.includes('accounts:sign'))return ok({localId:body.email,email:body.email,idToken:'t',refreshToken:'r',expiresIn:'3600'});
 const uid=url.split('/users/')[1];
 if(init.method==='PATCH'){server.docs[uid]=body;return ok(body)}
 return server.docs[uid]?ok(server.docs[uid]):no(404,'NOT_FOUND')}
function device(prefs){
 const ctx={localStorage:store(),fetch};vm.createContext(ctx);
 vm.runInContext(readFileSync(new URL('public/account.js',import.meta.url),'utf8'),ctx);
 if(prefs)ctx.localStorage.setItem('snow-prefs',JSON.stringify(prefs));
 const get=()=>JSON.parse(ctx.localStorage.getItem('snow-prefs'));
 return{a:ctx.SnowAccount,get,set:p=>ctx.localStorage.setItem('snow-prefs',JSON.stringify({...get(),...p}))}}

test('options follow an account across two devices',async()=>{
 const phone=device({fav:['kirkwood'],elev:'summit'}),laptop=device({fav:['alta'],elev:'mid'});
 await phone.a.enter('signUp','a@example.com','secret1');
 assert.equal(await laptop.a.enter('signInWithPassword','a@example.com','secret1'),true);
 assert.deepEqual([...laptop.get().fav],['kirkwood','alta']);
 assert.equal(laptop.get().elev,'summit');
 await phone.a.sync();
 laptop.set({fav:['alta']});await laptop.a.sync();
 phone.set({region:'utah'});await phone.a.sync();
 assert.deepEqual([...phone.get().fav],['alta'],'a removed favorite stays removed');
 await laptop.a.sync();
 assert.equal(laptop.get().region,'utah');
});

test('a wrong password says so and signs nothing in',async()=>{
 const d=device();
 await assert.rejects(d.a.enter('signInWithPassword','a@example.com','nope12'),/wrong/);
 assert.equal(d.a.session(),null);
});
