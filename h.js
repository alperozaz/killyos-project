window.T_=(n,dt=.05,r=false)=>{for(let i=0;i<n;i++)D.tick(dt,r)};
window.CAR=(k,x,z,yaw,o={})=>{const {app}=D,id='t'+k+Math.random().toString(36).slice(2,6);const s=D.sim.s;s.autos[id]={k,x,z,y:0,yaw,len:4.5,col:o.col||[.32,.05,.04],c:{battery:.9,engine:.9,tyres:.9,radiator:.9},key:1,hp:1,...o.r};D.city.taken.add(id);const c=D.drive.car(id,s.autos[id]);D.drive.list.push(c);D.drive.rest(c,1);return c};
window.GO=(x,z,yaw=0)=>{D.me.p.set(x,0,z);D.me.yaw=yaw;T_(3)};
window.UI=()=>document.getElementById('panel').innerText.slice(0,1500);
window.CL=(t)=>{const b=[...document.querySelectorAll('#panel button')].find(b=>b.innerText.trim().startsWith(t));if(!b)return 'no '+t;if(b.disabled)return 'off '+t;b.click();return 'ok'};
window.HUD=()=>{};
D.begin();D.opts.dead=0;D.sim.s.min=12*60;D.weather.pinned={t:20,rain:0,cloud:.2,wind:.2,snow:0,q:1,lies:0};
