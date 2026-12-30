window.PUT=(t,x,z,a=0)=>{const o={id:'t'+Math.random().toString(36).slice(2,7),...t,x,z,y:D.city.floor(x,z),a};D.sim.s.things.push(o);return o};
window.RIDE=(t,x,z,yaw)=>{const r=D.app.roll;if(D.me.mode==='roll')r.leave(1);D.me.p.set(x,D.city.floor(x,z),z);D.me.yaw=yaw;T_(3);const o=PUT(t,x,z,yaw);D.net.grab('things',o,()=>{});D.carry.lose(o);r.ride(o,x,z,yaw,o.y);T_(12);return r};
window.KEY=(k,on)=>{D.keys[k]=on?1:0;if(on)D.hit.add(k)};
window.ZOOM=(h,yaw,p)=>{const v=D.view;v.hg=v.h=h;v.yaw=v.goal=yaw;};
window.SHOT=()=>{D.tick(.016,true)};
window.TO=()=>document.getElementById('toast').textContent;
window.Q_=()=>{const q=D.app.roll.q;return Object.fromEntries(Object.entries(q).filter(([k,v])=>typeof v==='number').map(([k,v])=>[k,+v.toFixed(2)]))};
window.CLEAN=()=>{let s=document.getElementById('cl_');if(!s){s=document.createElement('style');s.id='cl_';s.textContent='#hud,#toast,#keys,#pads,#menu,#gauge,#quick,#acts{display:none!important}';document.head.append(s)}};
// a look from the side at the hero, near by
window.SIDE=(h=2.4,off=1.57)=>{const v=D.view,q=D.app.roll.q;v.hg=v.h=h;v.yaw=v.goal=(D.me.mode==='roll'?q.yaw:D.me.yaw)+off;for(let i=0;i<1;i++)D.tick(.004,true)};
window.SIDE=(h=2.6,off=1.57)=>{const v=D.view,q=D.app.roll.q,r=D.me.mode==='roll',p=D.me.p;v.hg=v.h=h;v.yaw=v.goal=(r?q.yaw:D.me.yaw)+off;v.c.set(p.x,p.y+.9,p.z);D.tick(.001,true)};
window.THING=()=>JSON.stringify(D.sim.s.things.filter(t=>/cycle|skate/.test(t.k)).map(t=>[t.k,+t.x.toFixed(1),+t.y.toFixed(2),+t.z.toFixed(1),+(t.a||0).toFixed(2),t.l||0]));
