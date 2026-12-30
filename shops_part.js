(async()=>{ // stand inside every enterable shop near the garage and list what is there
D.opts.dead=0; D.begin(); D.sim.s.min=60*13; const out=[]; let n=0,open=0,fit=0,bad=[]; const all=[]; for(const t of D.city.tiles.values()) if(t.ch) for(const c of t.ch) for(const b of c.blds) for(const s of b.shops) all.push(s);
const PART=window.PART||[0,1]; for(const s of all.filter((q,i)=>i%PART[1]===PART[0])){ const x=s.x+Math.sin(s.a)*1.2,z=s.z+Math.cos(s.a)*1.2; D.me.p.set(x,D.city.land(x,z),z); D.city.settle(x,z,50); n++; const o=Math.sin(s.a),q=Math.cos(s.a); if(!s.open){ out.push([s.n,s.k,'st'+s.st,s.w.toFixed(1),s.d.toFixed(1)]); continue; } open++;
 // walk in through the door by the collision code alone
 const P={x:s.x+q*(s.u+(s.off||0))+o*1.0,z:s.z-o*(s.u+(s.off||0))+q*1.0}; let ok=0; for(let i=0;i<140;i++){ P.x-=o*.03; P.z-=q*.03; D.city.collide(P,.27,s.y); if(D.city.room(P.x,P.z)===s&&i>60) ok=1; } if(!ok) bad.push([s.n,s.k,s.w,s.d,s.u,D.city.solid(P.x,P.z)?.n||0]); fit+=s.fit.length; out.push([s.n,s.k,'OPEN',s.w.toFixed(1),s.d.toFixed(1),s.fit.length]); }
return JSON.stringify({n,open,fit,bad,out}); })()
