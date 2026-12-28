import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

// A stand-in for localStorage and for the two Google services.
const store=()=>{const m=new Map();return{get length(){return m.size},key:i=>[...m.keys()][i],getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}};
const server={users:{},docs:{}};
async function fetch(url,init={}){
 const ok=j=>({ok:true,status:200,json:async()=>j}),no=(status,message)=>({ok:false,status,json:async()=>({error:{message}})});
if(server.offline)throw TypeError('Failed to fetch');
 const body=init.body&&JSON.parse(init.body);
 if(url.includes('accounts:signUp')){if(server.users[body.email])return no(400,'EMAIL_EXISTS');server.users[body.email]=body.password}
 if(url.includes('accounts:signInWithPassword')&&server.users[body.email]!==body.password)return no(400,'INVALID_LOGIN_CREDENTIALS');
 if(url.includes('accounts:sign'))return ok({localId:body.email,email:body.email,idToken:'t',refreshToken:'r',expiresIn:'3600'});
 if(server.down)return no(503,'UNAVAILABLE');
 const uid=url.split('/users/')[1];
 if(init.method==='PATCH'){server.docs[uid]=body;return ok(body)}
 return server.docs[uid]?ok(server.docs[uid]):no(404,'NOT_FOUND')}
function device(prefs){
 const ctx={localStorage:store(),fetch};vm.createContext(ctx);
 vm.runInContext(readFileSync(new URL('public/account.js',import.meta.url),'utf8'),ctx);
 if(prefs)ctx.localStorage.setItem('snow-prefs',JSON.stringify(prefs));
 const get=()=>JSON.parse(ctx.localStorage.getItem('snow-prefs'));
 return{a:ctx.SnowAccount,ls:ctx.localStorage,get,set:p=>ctx.localStorage.setItem('snow-prefs',JSON.stringify({...get(),...p}))}}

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

test('turning storm alerts off on one phone holds when another syncs, and signing out forgets them',async()=>{
 const one=device({fav:['alta']}),two=device({fav:[]}),K='snow-alerts',get=d=>JSON.parse(d.ls.getItem(K));
 await one.a.enter('signUp','b@example.com','secret1');
 one.ls.setItem(K,JSON.stringify({limit:12,devices:{a:{endpoint:'x'}}}));await one.a.sync();
 await two.a.enter('signInWithPassword','b@example.com','secret1');
 one.ls.setItem(K,JSON.stringify({limit:12,devices:{a:null}}));await one.a.sync();
 await two.a.sync();await one.a.sync();
 assert.equal(get(two).devices.a,null);assert.equal(get(one).devices.a,null);
 two.a.leave();assert.equal(two.ls.getItem(K),null);
});

test('two saved settings in a different order are not a change',async()=>{
 const d=device({fav:['alta']});
 await d.a.enter('signUp','c@example.com','secret1');
 d.ls.setItem('snow-alerts','{"limit":12}');await d.a.sync();
 d.ls.removeItem('snow-prefs');d.ls.setItem('snow-prefs','{"fav":["alta"]}');
 assert.equal(await d.a.sync(),false);
});

test('favorites added on two devices are both kept',async()=>{
 const one=device({fav:['kirkwood']}),two=device();
 await one.a.enter('signUp','f@example.com','secret1');await two.a.enter('signInWithPassword','f@example.com','secret1');
 one.set({fav:['kirkwood','alta']});two.set({fav:['kirkwood','snowbird']});
 await one.a.sync();await two.a.sync();await one.a.sync();
 assert.deepEqual([...two.get().fav].sort(),['alta','kirkwood','snowbird']);
 assert.deepEqual([...one.get().fav],[...two.get().fav]);
 one.set({fav:['snowbird','kirkwood']});two.set({fav:[...two.get().fav,'vail']});
 await one.a.sync();await two.a.sync();
 assert.deepEqual([...two.get().fav].sort(),['kirkwood','snowbird','vail'],'removed on one, added on the other');
});

test('the next person on a device does not get the last one\'s favorites',async()=>{
 const d=device({fav:['snowbird']});
 await d.a.enter('signUp','g@example.com','secret1');d.a.leave();
 assert.deepEqual([...d.get().fav],['snowbird'],'they stay on the device');
 d.set({fav:['snowbird','vail']});
 await d.a.enter('signUp','h@example.com','secret1');
 assert.deepEqual([...d.get().fav],['vail']);
 d.a.leave();await d.a.enter('signInWithPassword','g@example.com','secret1');
 assert.deepEqual([...d.get().fav],['snowbird']);
});

test('a failed save does not undo a sign-in, and errors are in plain words',async()=>{
 const d=device({fav:['alta']});server.down=true;
 await d.a.enter('signUp','e@example.com','secret1');server.down=false;
 assert.equal(d.a.session().email,'e@example.com');
 await d.a.sync();assert.ok(server.docs['e@example.com']);
 server.offline=true;await assert.rejects(d.a.enter('signInWithPassword','e@example.com','secret1'),/No connection/);server.offline=false;
 d.a.leave();await assert.rejects(d.a.remove(),/signed out/);
});

test('deleting an account takes its saved reports first, and still works while the account cannot hold any',async()=>{
 for(const closed of[true,false]){
  const log=[],saved=closed?[]:['aaaaaaaaaaaa','bbbbbbbbbbbb'],ctx={localStorage:store(),fetch:async(url,init={})=>{
   const ok=j=>({ok:true,status:200,json:async()=>j}),part=url.split('/users/')[1];
   if(!part){if(url.includes('accounts:delete'))log.push('account');return ok({localId:'u',email:'u',idToken:'t',refreshToken:'r',expiresIn:'3600'})}
   if(part.startsWith('u/saved')&&closed)return{ok:false,status:403,json:async()=>({error:{message:'Missing or insufficient permissions.'}})};
   if(part.startsWith('u/saved?'))return ok(saved.length?{documents:saved.map(n=>({name:'x/users/u/saved/'+n}))}:{});
   if(init.method==='DELETE'){log.push(part);if(part!=='u')saved.splice(saved.indexOf(part.split('/').pop()),1)}
   return ok({fields:{options:{stringValue:'{}'}}})}};
  vm.createContext(ctx);vm.runInContext(readFileSync(new URL('public/account.js',import.meta.url),'utf8'),ctx);
  await ctx.SnowAccount.enter('signInWithPassword','u','secret1');await ctx.SnowAccount.remove();
  assert.deepEqual(log,closed?['u','account']:['u/saved/aaaaaaaaaaaa','u/saved/bbbbbbbbbbbb','u','account']);assert.equal(ctx.SnowAccount.session(),null)}
});
