// Shows storm alerts. It keeps no copies of the site, so it can never serve an old page.
addEventListener('install',()=>skipWaiting());
addEventListener('activate',e=>e.waitUntil(clients.claim()));
addEventListener('push',e=>{let n={};try{n=e.data.json().notification||{}}catch{}
 e.waitUntil(registration.showNotification(n.title||'Snow is on the way',{body:n.body||'Open Storm Sense for the forecast.',icon:'icon.png',data:{url:n.navigate}}))});
addEventListener('notificationclick',e=>{e.notification.close();
 const url=new URL(e.notification.data?.url||'./',registration.scope).href;
 e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(async([c])=>{
  if(c)try{await c.focus();return await c.navigate(url)}catch{}
  return clients.openWindow(url)}))});
