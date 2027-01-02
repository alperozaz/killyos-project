// The clock and the year: how long an hour lasts, which season it is, when the sun comes up, and what the season does to leaves, grass and snow.
// Everything here follows from the number of the day, so everybody in a shared world sees the same. The server reads the first lines too.
const { cos, sin, PI, floor, min, max } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
// real seconds in an hour of the game, and so minutes of the game in a second
export const HOUR = 90, PACE = 60 / HOUR;
// days in a season and in a year. Day 19, the first there is, is the third day of autumn
export const SEASON = 7, YEAR = SEASON * 4, SEASONS = ['spring', 'summer', 'autumn', 'winter'], AHEAD = 2;
// how far through the year an hour is, counted from the first midnight: 0 is the first of spring, .25 of summer, .5 of autumn, .75 of winter
export const yearAt = H => { const y = (H / 24 - 19 + AHEAD) / YEAR + .5; return y - floor(y); };
// d: which day of the season, from 1. left: days until the next one begins
export const seasonOf = day => { const n = ((floor(day) - 19 + AHEAD + YEAR / 2) % YEAR + YEAR) % YEAR, i = floor(n / SEASON), d = n % SEASON + 1; return { i, n: SEASONS[i], d, left: SEASON - d + 1, next: SEASONS[(i + 1) % 4] }; };
// 1 on the shortest day, just before the new year, and -1 on the longest
const depth = q => cos((q - .805) * 2 * PI);
export const sunrise = q => 6.5 + 1.25 * depth(q), sunset = q => 19 - 1.7 * depth(q);
// the hour it looks like: the same sky as on a day that runs from six to seven in the evening
export function sunHour(h, q) { const a = sunrise(q), b = sunset(q); return h < a ? h / a * 6 : h < b ? 6 + (h - a) / (b - a) * 13 : 19 + (h - b) / (24 - b) * 5; }
// how high the sun gets, and how much of its strength is left
export const sunHigh = q => .75 - .26 * depth(q), sunStrong = q => 1 - .10 * depth(q);
// degrees: coldest a few weeks into winter, warmest a few weeks into summer
export const warmth = q => 14.1 - 11.1 * cos((q - .895) * 2 * PI);
// how fast things grow in the garden. 1 is what is written on the packet
export const grows = q => .96 - .5 * cos((q - .895) * 2 * PI);
// when it can be dug up, planted as long ago as age, in hours of good weather
export const ripe = (age, q) => { const n = Math.ceil((72 - age) / 24 / grows(q)); return `${n} day${n > 1 ? 's' : ''}`; };
// how much colder than the air of an autumn day the sea feels
export const seaCold = q => 9 + 3.4 * cos((q - .93) * 2 * PI);

// ---------- what the shaders are told ----------
// q: the year, going on past 1 until the new leaves are out. snow: how much lies, 0 to 1. turf: colour the grass is pulled towards, and how far
export const LOOKS = { q: { value: .57 }, snow: { value: 0 }, turf: { value: [1, 1, 1, 0] } };
const TURF = [[0, .85, 1.05, .52, .75], [.10, .62, 1.10, .42, .85], [.25, .66, 1.04, .44, .85], [.42, 1.18, 1.04, .54, .80], [.55, 1.05, 1.00, .60, .50], [.70, 1.14, .92, .58, .70], [.85, .98, .92, .70, .80], [1, .85, 1.05, .52, .75]];
export function tell(q, snow) { LOOKS.q.value = q < .40 ? q + 1 : q; LOOKS.snow.value = snow; let i = 0; while (q > TURF[i + 1][0]) i++; const a = TURF[i], b = TURF[i + 1], t = (q - a[0]) / (b[0] - a[0]); for (let k = 0; k < 4; k++) LOOKS.turf.value[k] = lerp(a[k + 1], b[k + 1], t); return LOOKS.turf.value; }

// snow lies on whatever faces up, first in patches. w: where in the world, up: how far it faces up, o: how much it is swept off there
export const SNOW = `uniform float snow;float snH(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}float snN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(snH(i),snH(i+vec2(1.,0.)),f.x),mix(snH(i+vec2(0.,1.)),snH(i+1.),f.x),f.y);}
float snowOn(vec3 w,float up,float o){float n=snN(w.xz*.55)*.55+snN(w.xz*2.3)*.30+snN(w.xz*7.)*.15,s=snow*1.35-o;return smoothstep(.30,.72,up)*smoothstep(1.-s,1.28-s,n+.14);}
vec3 snowC(vec3 w){return vec3(.60,.65,.73)*(.90+.16*snN(w.xz*5.));}\n`;
export const SNOWED = (o = '0.', at = '(vec4(-vViewPosition-viewMatrix[3].xyz,0.)*viewMatrix).xyz') => `if(snow>.004){vec3 sw=${at};float sk=snowOn(sw,(vec4(normal,0.)*viewMatrix).y,${o});diffuseColor.rgb=mix(diffuseColor.rgb,snowC(sw),sk);}`;
// lets snow lie on a material that has none of the above in it yet
export function snowy(m, o) { const was = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m); m.onBeforeCompile = (s, r) => { was?.call(m, s, r); s.uniforms.snow = LOOKS.snow; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + SNOW).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + SNOWED(o)); }; const k = was?.toString().length || 0; m.customProgramCacheKey = () => 'snow' + k + (o || '') + (key ? key() : ''); return m; }

// ---------- leaves ----------
// h: one tree's own number, so they do not all turn on the same day. v: one leaf cluster's. tn is 1 + v on leaves and 0 on wood
const LEAF = `uniform float q;float lfH(float n){return fract(sin(n*91.345)*47453.5);}float treeH(){return fract(dot(instanceColor,vec3(37.1,53.7,91.3)));}
float bareOf(float t){return smoothstep(.655,.745,t)*(1.-smoothstep(.985,1.085,t));}\n`, FALLEN = `if(tn>.5){float h=treeH();if(lfH(tn+h*7.)<bareOf(q-(h-.5)*.05)*1.02)transformed=vec3(0.,2.4,0.);}`;
// a tree that is green in summer, turns in autumn, stands bare in winter and flowers or greens in spring. evergreen: scrub, which only fades
export function leafy(m, evergreen) {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => {
    was.call(m, s, r); s.uniforms.q = LOOKS.q; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + LEAF).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (evergreen ? '' : FALLEN)).replace('vColor=color*mix(vec3(1.),instanceColor,tn);', evergreen ? 'vColor=color*mix(instanceColor,instanceColor*vec3(1.30,1.0,.8),smoothstep(.5,.66,q)*(1.-smoothstep(1.,1.12,q)));'
      : `vColor=color;if(tn>.5){float h=treeH(),h1=lfH(h*3.3),v=lfH(tn*1.7+h),t=q-(h-.5)*.05;vec3 sm=mix(vec3(.026,.052,.013),vec3(.050,.072,.017),h1),fr=mix(vec3(.066,.126,.020),vec3(.098,.142,.022),h1),au=h<.36?vec3(.170,.070,.012):h<.68?vec3(.215,.140,.022):h<.82?vec3(.130,.036,.011):vec3(.104,.082,.020);au*=.72+.56*v;
      vec3 c=t<1.?mix(sm,au,smoothstep(0.,.35,smoothstep(.49,.645,t)*1.35-v*.35)):mix(fr,sm,smoothstep(1.13,1.28,t));if(t>.98)c=mix(c,vec3(.55,.40,.43),step(.80,h)*step(.3,v)*(1.-smoothstep(1.10,1.15,t)));vColor=color*c;}`);
  }; m.customProgramCacheKey = () => 'leaf' + (evergreen ? 1 : 0) + key; return m;
}
// and the shadow of the same tree
export function leafShade(m) { m.onBeforeCompile = s => { s.uniforms.q = LOOKS.q; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float tn;\n' + LEAF).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + FALLEN); }; m.customProgramCacheKey = () => 'leafshade'; return m; }
// the building he is in: a hill between it and the camera, and what grows on it, is left out where it would hide the floor he is on. vp: the spot as the camera sees it
export const PIT = '\nuniform vec4 pit,pitR;void inPit(vec3 vp){if(pitR.x>0.){vec3 wp=(inverse(viewMatrix)*vec4(vp,1.)).xyz;if(wp.y>pitR.z+.04){vec3 cd=isOrthographic?-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]):normalize(wp-cameraPosition);if(cd.y<-.05){vec3 h=wp+cd*((pitR.z-wp.y)/cd.y);vec2 q=h.xz-pit.xy,e=vec2(dot(q,vec2(pit.w,-pit.z)),dot(q,pit.zw));vec2 m=abs(e)-pitR.xy;if(m.x<0.&&m.y<0.)discard;}}}}\n';
