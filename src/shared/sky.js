// ONE EVENING, ONE FOG. Lifted from reference/street.html, sections 2 and 2b, with the woods haze of reference/trail.html.
// setEvening(degrees) moves the sun from 8 degrees up to -3; sky, haze, lamp, fill, sea, windows and street lamps follow.
// setFog(0 to 1) rolls the fog in: one layer with a height, the same from inside, below and above; one function for sky, houses and sea.
import * as THREE from 'three/webgpu';
import {Fn,If,vec2,vec3,vec4,float,uniform,texture,positionWorld,positionLocal,cameraPosition,mix,smoothstep,floor,abs,max,min,length,clamp,exp,pow,dot,normalize,select,output,log2,cameraViewMatrix} from 'three/tsl';
import {R,lerp,clamp01,ss,D3,N3,pxU} from './base.js';
import {noiseT,noi,NS} from './noise.js';
import {LIGHT} from './device.js';
import {airTable} from './airtable.js';

const C=x=>new THREE.Color(x), sunAt=(az,alt,v=new THREE.Vector3())=>v.set(Math.sin(az*R)*Math.cos(alt*R),Math.sin(alt*R),-Math.cos(az*R)*Math.cos(alt*R));
// SUN is the disc you see. KEY is the lamp that lights the scene: five degrees further north, so gold rakes along one row of fronts
// and every sill and bay throws a small shadow. Square down the street the light would miss both rows and leave them flat.
/** degrees by which sun and lamp stand further south than they truly do. Only at sea: the waves run along the beach, and the sun should shine into them */
export const sunTurn={deg:0};
/** every west window of the city catching the sun at once (src/week/sealife.js): 0 to 1 one after the other, from the beach up to the hills; 1 to 2 they lose it again, the low ones first. y = height of the window, r = its own chance */
export const blaze=uniform(0),caught=(y,r)=>{const c=clamp(y.sub(8).div(105),0,1),a=c.mul(.45).add(r.mul(.45));return smoothstep(a,a.add(.10),blaze).mul(smoothstep(c.mul(.8).add(1.12),c.mul(.8).add(1.0),blaze.add(r.mul(.12))))};
const DISC=1.25, SUN=sunAt(267,4), KEY=sunAt(272,5), sunU=uniform(SUN), sunC=uniform(C(0)), dayC=uniform(C(0)), haloC=uniform(C(0)), glintC=uniform(C(0)), nightU=uniform(.5);   // glintC: the sun as water shows it, bright until the disc is gone
const skyU=[0,1].map(()=>[0,1,2,3,4].map(()=>uniform(C(0)))), cloudU=[0,1,2,3].map(()=>uniform(C(0)));
// at = height of the sun's top edge above the sea, in degrees: 8 at the start of a run, 0 the moment it is gone, below that dusk.
// to, away: five sky colors from the horizon to overhead, facing the sun and facing away from it. cloud: shaded side away and toward, lit side away and toward
const EVENING=[
 {at:34, to:[0xe6e8e4,0xc6d9ea,0x98c0ea,0x6198dc,0x3b74c6],away:[0xd3e0ea,0xb2cdea,0x86b3e6,0x5590d8,0x336cc0],cloud:[0xc4cfdf,0xdce4ec,0xf6f8fb,0xffffff],lamp:0xfff0d6,power:5.4,halo:[.07,.07,.06],fill:0xe2ebf6,ground:0xbba88a,soft:1.05,env:.50,night:.05,fog:[0xe6eaec,0xcfd8df,0xdbe2e7,0xb4bec8,0xf6f1e8,0xfff6e6],fogSoft:1.7,fogEnv:.85},
 {at:8,  to:[0xffe0a2,0xffcf92,0xf6b99e,0xb3a8d2,0x5c86cc],away:[0xdab9bc,0xd0b3c8,0xaea8d6,0x829dd9,0x4c7bc6],cloud:[0xc6b1cc,0xe2bbae,0xf3d8d6,0xffeecb],lamp:0xffcb92,power:5.2,halo:[.24,.30,.20],fill:0xdfe0f0,ground:0xb8946e,soft:.86,env:.45,night:.22,fog:[0xdfdcd6,0xa8b6c6,0xc6d0dc,0x9ba3af,0xffdaaa,0xffe6c6],fogSoft:1.5,fogEnv:.78},
 {at:5,  to:[0xffbe5a,0xff9f58,0xee8070,0xa87bb0,0x5a69b6],away:[0xb487a6,0xc48eae,0xa686bd,0x7a7dc0,0x4a5cab],cloud:[0xa06f9c,0xd98a94,0xe5a0b4,0xffd690],lamp:0xffb468,power:5.3,halo:[.30,.40,.16],fill:0xd9d4e6,ground:0xb08a66,soft:.80,env:.42,night:.50,fog:[0xd4cdc9,0x99a7ba,0xb4c0cf,0x8f98a8,0xffc082,0xffd4aa],fogSoft:1.3,fogEnv:.76},
 {at:2.5,to:[0xffa045,0xfc7c48,0xdc6468,0x9068a6,0x4754a4],away:[0x98739e,0xb67da2,0x9273b0,0x666bb0,0x3a4a96],cloud:[0x845f94,0xc06a80,0xd58aa6,0xffb072],lamp:0xff9450,power:4.3,halo:[.30,.28,.08],fill:0xc6bce0,ground:0x9c7466,soft:.95,env:.50,night:.75,fog:[0xc8b6b3,0x8e9ab1,0xa5b0c5,0x83879a,0xffa062,0xffbd90],fogSoft:1.3,fogEnv:.82},
 {at:0,  to:[0xff8038,0xec6048,0xb5506e,0x674e92,0x31407f],away:[0x66598d,0x85669a,0x6d5f9e,0x4b5596,0x293a78],cloud:[0x584a80,0x94507c,0xa8638f,0xff7a60],lamp:0xff7a4a,power:.62,halo:[.12,.07,.02],fill:0xa9a6d6,ground:0x7d6680,soft:1.45,env:.80,night:1.0,fog:[0xb4a0a7,0x838da7,0x97a1ba,0x76788f,0xf27e58,0xea9c82],fogSoft:1.6,fogEnv:1.05},
 {at:-3, to:[0xe07448,0xb35a74,0x74509a,0x47509a,0x25377a],away:[0x4e5491,0x5a5a9a,0x4c5695,0x384a8a,0x223472],cloud:[0x33356a,0x4c3c70,0x5d4a80,0xb0567a],lamp:0xe0708a,power:.34,halo:[0,0,0],fill:0x8f97d6,ground:0x5c5880,soft:2.0,env:1.15,night:1.35,fog:[0x5e617e,0x5d6179,0x696e88,0x4a4f67,0xa45a5c,0x5d5468],fogSoft:2.3,fogEnv:1.5},
 {at:-15,to:[0x3c4468,0x2f3a62,0x25315a,0x1c284e,0x151f42],away:[0x4a4a66,0x343d62,0x283459,0x1e2a4f,0x162043],cloud:[0x232b4c,0x283154,0x323b60,0x3b4468],lamp:0xb4c2ea,power:.42,halo:[0,0,0],fill:0x97a4d4,ground:0x565a78,soft:.95,env:.80,night:1.35,fog:[0x262d4a,0x242b47,0x2b3350,0x1f2540,0x343650,0x2b3048],fogSoft:1.0,fogEnv:.80}];
// the sky away from the sun is a quieter blue than the table of the sample: a quarter of its color gives way to gray, more toward the top
for(const r of EVENING)r.away=r.away.map((h,i)=>{const k=[.06,.10,.20,.27,.27][i],q=[h>>16,h>>8&255,h&255],g=q[0]*.3+q[1]*.59+q[2]*.11;return q.reduce((o,v)=>o<<8|Math.round(v+(g*1.04-v)*k),0);});
const E=[0,.045,.13,.32,.75];
/* the five evenings, Monday to Friday. Each leans the table above toward its own colors, keeps the brightness, and has its own clouds and its own moon.
   to, away: where the five steps of the sky lean, k and ka how far.  low: puffs [from, to, strength].  feather: long streaks.  high: a sheet of small high clouds.  fire: how hot clouds burn after the sun is gone
   moon: degrees right of the tower as seen from the log, how high, how fast it climbs while the sun sinks (reference/week.md) */
const WEEK=[
 {to:[0xffdc88,0xffd07c,0xf2c894,0xb4c2cc,0x5e92d2],k:.78,away:[0xd8beb0,0xc4b8c0,0xa8b8d2,0x82a8da,0x5488cc],ka:.62,low:[.62,.88,.36],feather:.80,high:0,fire:1,moon:[47,21,.4]},
 {to:[0xffc890,0xf0b08c,0xcfa0a8,0x94a0c4,0x5c7cb8],k:.25,away:[0xb4b0be,0xa8aac4,0x9aa8cc,0x7c98cc,0x587cbc],ka:.30,low:[.50,.74,.70],feather:.25,high:0,fire:1,moon:[34,18,.5]},
 {to:[0xff9a48,0xff7644,0xea5660,0x9460a8,0x4654a2],k:.16,away:[0xa8789e,0xbc7ea0,0x9672ae,0x6a6cb2,0x3c4c98],ka:.10,low:[.54,.80,.45],feather:.30,high:1,fire:1.75,moon:[22,15,.6]},
 {to:[0xffd0b0,0xf4bcb0,0xc8b0c6,0x8aa4d2,0x4c78c0],k:.62,away:[0xbcb4c4,0xaab0ce,0x94aad4,0x7298d4,0x4a76c0],ka:.50,low:[.56,.82,.55],feather:.30,high:.30,fire:1.1,moon:[10,10.5,.5]},
 {to:[0xffa450,0xff8c50,0xf07a7c,0xa070b4,0x4a50a4],k:.55,away:[0xd08e98,0xc888a6,0xa080bc,0x7478c0,0x4452a8],ka:.45,low:[.74,.98,.14],feather:.10,high:0,fire:1.15,moon:[-1.5,5.8,.5]}];
const lum=c=>c.r*.32+c.g*.5+c.b*.18,lean=(h,d,k,late=0)=>{const c=C(h),q=C(d);q.g*=1-.30*late;q.b*=1-.10*late;return c.lerp(q.multiplyScalar(lum(c)/lum(q)),k)},TABLE=WEEK.map(w=>EVENING.map((r,n)=>({...r,to:r.to.map((h,i)=>lean(h,w.to[i],w.k*[.12,1,1,1,.86,.72,0][n],[0,0,.1,.45,1,1,0][n]*[1,1,.6,0,0][i])),away:r.away.map((h,i)=>lean(h,w.away[i],w.ka*[.12,1,1,1,1,1,0][n])),cloud:r.cloud.map(h=>C(h))})));
const skyDay={is:0,was:0,k:1},lowU=uniform(new THREE.Vector4(.47,.70,.8,0)),highU=uniform(0),moonU=uniform(new THREE.Vector3(1,.3,0).normalize()),moonX=uniform(new THREE.Vector3(0,0,1)),moonY=uniform(new THREE.Vector3(0,1,0)),moonC=uniform(C(0)),MOON=.62;   // MOON: its radius in degrees, a little more than twice the true one; the sun of this game is drawn larger still
/** another evening: at once, or within a second (then call dayStep every frame until it says no) */
const setDay=(i,now=true)=>{if(i===skyDay.is&&skyDay.k===1)return;skyDay.was=skyDay.is;skyDay.is=i;skyDay.k=now?1:0},dayStep=dt=>{if(skyDay.k>=1)return false;skyDay.k=Math.min(1,skyDay.k+dt/.9);return true};
const both=(a,b,k)=>Array.isArray(a)?a.map((v,i)=>both(v,b[i],k)):a.isColor?a.clone().lerp(b,k):lerp(a,b,k),rowOf=i=>{const b=TABLE[skyDay.is][i];if(skyDay.k>=1)return b;const a=TABLE[skyDay.was][i],k=ss(0,1,skyDay.k);return{...b,to:both(a.to,b.to,k),away:both(a.away,b.away,k),cloud:both(a.cloud,b.cloud,k)}},weekOf=()=>{const b=WEEK[skyDay.is];if(skyDay.k>=1)return b;const a=WEEK[skyDay.was],k=ss(0,1,skyDay.k);return{low:both(a.low,b.low,k),feather:lerp(a.feather,b.feather,k),high:lerp(a.high,b.high,k),fire:lerp(a.fire,b.fire,k),moon:b.moon}};
// one sky function: the dome, the haze, the glass and the sea all use it, so distance melts into sky without a line
// The light version looks it up in a small table instead (airtable.js); the dome itself is always worked out in full
let table=null;const skyFull=Fn(([dir])=>{const h=max(dir.y,0).toVar(),toward=pow(clamp(dot(normalize(dir.xz),normalize(sunU.xz)).mul(.5).add(.5),0,1),1.6).toVar(),m=max(dot(dir,sunU),0).toVar();
  const ramp=s=>s.reduce((c,x,i)=>i?mix(c,x,smoothstep(E[i-1],E[i],h)):x,s[0]);
  return mix(ramp(skyU[1]),ramp(skyU[0]),toward).add(haloC.mul(pow(m,9).mul(.18).add(pow(m,60).mul(.62)).add(pow(m,700).mul(1.3))))}),skyCol=LIGHT?d=>table.sky(d):skyFull;

/* ---------- 2b. FOG [COPY]: one layer with a height, the same from inside, from below and from above. setFog(0 to 1) rolls it in ---------- */
// How thick the fog is: `low` at the street, `dense` in the deck between about 40 and 200 m, nothing above. Toward the sea the deck lifts and the air below it clears.
// All of this is made of straight ramps, and the area under a ramp is known. So the fog along ANY line of sight is
//   length x the average of each ramp between its two ends = (rise(end) - rise(start)) / (end - start). Nothing marches, and the camera's half is worked out once a frame
const FOG={low:.0085,lowSea:.0002,dense:.021,base:[34,60],top:[168,206],lift:92,opens:[1150,1650],edge:3700,wind:1.5};
const rise=(x,a,b)=>{const t=clamp01((x-a)/(b-a));return t*t*(b-a)/2+Math.max(x-b,0)};   // the area under a ramp that climbs from 0 at a to 1 at b
const liftAt=a=>FOG.lift*clamp01((a-FOG.opens[0])/(FOG.opens[1]-FOG.opens[0])),mean=(r,x,y)=>{let d=y-x;if(Math.abs(d)<.5)d=.5;return(rise(x+d,...r)-rise(x,...r))/d};
const fogNow={f:0,g:0,k:0,at:0,baked:-9},west=p=>p.x*D3[0]+p.z*D3[1];   // f: the dial, g: how far the light has turned, k: how thick
const fogDepth=(p,q,L)=>{const a=west(p),b=west(q),over=mean(FOG.top,p.y,q.y);return fogNow.k*L*L/(L+14)*((FOG.low+(FOG.lowSea-FOG.low)*mean(FOG.opens,a,b))*(1-over)+(FOG.dense-FOG.low)*Math.max(0,mean(FOG.base,p.y-liftAt(a),q.y-liftAt(b))-over))};
const baseU=uniform(new THREE.Vector2(34,60)),topU=uniform(new THREE.Vector2(168,206));
export const setFogHeights=(base,top)=>{FOG.base=base;FOG.own=FOG.top=top;baseU.value.set(...base);topU.value.set(...top)};
// By the sea the lid is as high as over the street, in the park, too. Its own top (low, so that the summit looks out) lay below the lifted deck there: the lid ended along the coast, an upright border in the sky. And it ends 1 km out there, not 2: the sun, still high when this ride begins, comes in under it
const TOP=[168,206],topAt=a=>{const own=FOG.own??=FOG.top,c=ss(700,1150,a);TOP[0]=own[0]+(168-own[0])*c;TOP[1]=own[1]+(206-own[1])*c;topU.value.set(TOP[0],TOP[1]);FOG.rim=FOG.edge-(206-own[1])*12*c;return FOG.top=TOP};
const V4=()=>uniform(new THREE.Vector4()),fogU=uniform(0),fogMix=uniform(0),fogK=uniform(0),fogA=V4(),fogB=V4(),fogP=V4(),windU=uniform(0),sunThru=uniform(1),fogCoin=uniform(0),clearU=uniform(1),fogC=[0,1,2,3,4,5].map(()=>uniform(C(0))),D2=vec2(D3[0],D3[1]),N2=vec2(N3[0],N3[1]);
/** THE OCEAN THAT LOOMS. Seen down the long streets of the Sunset the sea seems to stand up behind the last houses, higher and closer than it is. loomU is how steeply it climbs from the waterline outward (a tangent, 0 on the beach and at sea);
 *  everything that lies out there climbs with it: loomY(meters west) is added to its height. The sky leans by the same amount, so sun, glow and clouds keep their true place above the horizon: level(direction) is where one looks in the sky as it really is */
const LOOM={from:1770,soft:90},loomU=uniform(0),loomK=clamp(loomU.mul(14),0,1),loomY=a=>{const x=max(float(a).sub(LOOM.from),0),k=min(x,LOOM.soft);return loomU.mul(k.mul(k).div(2*LOOM.soft).add(max(x.sub(LOOM.soft),0)))},level=V=>normalize(vec3(V.x,V.y.sub(loomU.mul(max(dot(V.xz,D2),0))),V.z)),lifted=p=>vec3(p.x,p.y.add(loomY(dot(p.xz,D2))),p.z);
// fogA: the camera's meters west, height, height below the lift, nothing.  fogB: the three areas at the camera (west, base, top).  fogP: camera above the deck, lid overhead, just under the top, how far out the deck reaches
// clearU: fades to 0 while the camera goes deep inside. There the evening sky and its haze cannot be seen, so they are not computed
// fogC: toward the west, toward the east, overhead, the lid, the light under its rim, the sun behind it all
const riseN=(x,r)=>{const[a,b]=Array.isArray(r)?r.map(v=>float(v)):[r.x,r.y],t=clamp(x.sub(a).div(b.sub(a)),0,1);return t.mul(t).mul(b.sub(a).mul(.5)).add(max(x.sub(b),0))},meanN=(r,x,d,at0)=>{const e=select(abs(d).lessThan(.5),float(.5),d).toVar();return riseN(x.add(e),r).sub(at0).div(e)};
const depthN=(V,L)=>{const da=dot(V.xz,D2).mul(L).toVar(),dy=V.y.mul(L).toVar(),up=clamp(fogA.x.add(da).sub(FOG.opens[0]).div(FOG.opens[1]-FOG.opens[0]),0,1).mul(FOG.lift),dh=fogA.y.add(dy).sub(up).sub(fogA.z).toVar();
  const over=meanN(topU,fogA.y,dy,fogB.z).toVar(),low=float(FOG.low).sub(meanN(FOG.opens,fogA.x,da,fogB.x).mul(FOG.low-FOG.lowSea)),deck=max(meanN(baseU,fogA.z,dh,fogB.y).sub(over),0);
  return low.mul(over.oneMinus()).add(deck.mul(FOG.dense-FOG.low)).mul(L.mul(L).div(L.add(14))).mul(fogK)};   // L*L/(L+14): the first 15 m stay almost clear, so near paint keeps its color
// the noise read smoothly (the fraction is eased) and turned by 30 degrees: read plainly, a magnified texture draws faint upright lines into an empty sky
const soft=(p,l=1)=>{const N=NS/2**l,q=vec2(p.x.mul(.866).sub(p.y.mul(.5)),p.x.mul(.5).add(p.y.mul(.866))).mul(N).add(.5).toVar(),i=floor(q),f=q.sub(i);return texture(noiseT,i.add(f.mul(f).mul(f.mul(-2).add(3))).sub(.5).div(N)).level(l).r};
// the light inside: no source, cool silver, a warm heart where the sun must be. Near the sea a dark ceiling with a glowing rim
const fogFull=Fn(([V])=>{const w=dot(V.xz,normalize(sunU.xz)).div(max(length(V.xz),.001)).mul(.5).add(.5),wst=w.mul(w).toVar(),up=max(V.y,0).toVar(),m=max(dot(V,sunU),0).toVar();
  const c=mix(mix(fogC[1],fogC[0],wst),fogC[2],smoothstep(0,.6,up)).mul(float(1).sub(smoothstep(0,.6,V.y.negate()).mul(.22))).toVar();
  const sq=x=>{const y=x.toVar();return y.mul(y).toVar()},m8=sq(sq(sq(m))),m32=sq(sq(m8)),m256=sq(sq(sq(m32)));   // powers by squaring: cheaper than three pow()
  c.addAssign(fogC[5].mul(m8.mul(.17).add(m32.mul(.15)).add(m256.mul(.12))).mul(float(1).sub(fogP.y)));
  If(fogP.y.greaterThan(0),()=>{const q=V.xz.div(up.add(.10)),n=soft(vec2(dot(q,D2).mul(.05).add(windU.mul(.0006)),dot(q,N2).mul(.028)),0).mul(.7).add(soft(vec2(dot(q,D2).mul(.16).add(windU.mul(.0012)),dot(q,N2).mul(.09)),0).mul(.3)).toVar();
    const rim=exp(up.mul(-13)).mul(wst).mul(wst);c.assign(mix(c,mix(fogC[3].mul(n.mul(1.3).add(.42)),fogC[4],rim.mul(n.mul(1.5).sub(.15).clamp(0,1))),smoothstep(-.01,.05,V.y).mul(fogP.y)))});
  return c.mul(float(1).add(fogP.z.mul(up.mul(.5).add(.35))))}),fogLight=LIGHT?d=>table.fog(d):fogFull;
if(LIGHT)table=airTable({to:skyU[0],away:skyU[1],halo:haloC,sun:sunU,fog:fogC,place:fogP,day:dayC,share:fogU,env:()=>scene.environmentIntensity,fill:()=>fill});
// from above: where the line of sight meets the rolling top, and which side of each billow faces the sun. The colors are the evening's own clouds
const fogTop=LIGHT?Fn(([V])=>{const cam=cameraPosition,fall=max(V.y.negate(),.004),over=max(cam.y.sub(topU.y).add(12),6),p=cam.xz.add(V.xz.mul(over.div(fall))).toVar(),q=vec2(dot(p,D2).add(windU.mul(2)),dot(p,N2)),blur=log2(pxU.mul(over).div(fall.mul(fall)).mul(NS/3000).add(1)),n=texture(noiseT,q.div(vec2(1500,2100))).level(blur).r.mul(.66).add(texture(noiseT,q.div(vec2(420,560))).level(blur.add(1.8)).r.mul(.34)),w=dot(V.xz,normalize(sunU.xz)).div(max(length(V.xz),.001)).mul(.5).add(.5),wst=w.mul(w).toVar();
  const c=mix(mix(cloudU[0],cloudU[1],wst.mul(.6)),mix(cloudU[2],cloudU[3],wst),smoothstep(.36,.62,n));return mix(c,skyCol(vec3(V.x,.01,V.z)).mul(.97),smoothstep(700,9000,length(p.sub(cam.xz))).mul(.85))}):Fn(([V])=>{const cam=cameraPosition,fall=max(V.y.negate(),.004),over=max(cam.y.sub(topU.y).add(12),6),S=normalize(sunU.xz);
  const at=h=>cam.xz.add(V.xz.mul(h.div(fall))),blur=log2(pxU.mul(over).div(fall.mul(fall)).mul(NS/3000).add(1)).toVar(),read=(p,l)=>texture(noiseT,p).level(l).r,hill=q=>{const p=vec2(dot(q,D2).add(windU.mul(2)),dot(q,N2));return read(p.div(vec2(1500,2100)),blur).mul(.66).add(read(p.div(vec2(420,560)),blur.add(1.8)).mul(.34))};
  const n=hill(at(over)).toVar();n.assign(hill(at(over.sub(n.sub(.5).mul(44)))));const p=at(over.sub(n.sub(.5).mul(44))).toVar(),far=length(p.sub(cam.xz)).toVar();
  const lit=smoothstep(0,1,hill(p).sub(hill(p.add(S.mul(90)))).mul(3.6).add(hill(p).sub(.5).mul(.7)).add(.52)).toVar(),w=dot(V.xz,S).div(max(length(V.xz),.001)).mul(.5).add(.5),wst=w.mul(w).toVar();
  const c=mix(mix(cloudU[0],cloudU[1],wst.mul(.6)),mix(cloudU[2],cloudU[3],wst),lit).toVar();c.assign(mix(c,vec3(dot(c,vec3(.32,.5,.18))).mul(vec3(1.06,1,.97)),.16));
  return mix(c,skyCol(normalize(vec3(V.x,.01,V.z))).mul(.97),smoothstep(700,9000,far).mul(.85))});
// rgb: the color of the fog in this direction. a: how much it hides of a thing L meters away. The sky, the houses and the sea all ask here, so nothing has an edge
const fogSee=Fn(([V,L])=>{const cam=cameraPosition,deep=depthN(V,L).toVar(),o=vec4(0).toVar();
 If(deep.greaterThan(.002),()=>{   // a tree in the sun above the clouds has no fog in front of it and pays nothing
  // wisps: soft noise read where the line of sight crosses three sheets of air. A wisp passes in front of what is behind it and drifts inland with the wind
  const air=(r,s,lift)=>{const p=cam.add(V.mul(r));return soft(vec2(dot(p.xz,D2).add(windU),dot(p.xz,N2).mul(.6).add(p.y.mul(lift))).div(s)).sub(.5)};
  if(LIGHT){const n=air(60,150,1.8).mul(smoothstep(35,105,L)).toVar(),c=fogLight(V).mul(max(n,0).mul(.45).add(.985)).toVar();If(fogP.x.greaterThan(0),()=>{c.assign(mix(c,fogTop(V),fogP.x.mul(smoothstep(.06,-.01,V.y))))});o.assign(vec4(c,float(1).sub(exp(deep.mul(max(n.mul(1.8).add(1),.25)).mul(fogP.y.mul(smoothstep(.05,.3,V.y)).mul(3).add(1)).negate()))));return}
  const n1=float(0).toVar(),n2=float(0).toVar(),n3=float(0).toVar();If(L.greaterThan(8),()=>{n1.assign(air(22,64,1.9))});If(L.greaterThan(35),()=>{n2.assign(air(60,150,1.8))});If(L.greaterThan(95),()=>{n3.assign(air(180,420,1.6))});   // near things need no noise at all
  n1.mulAssign(smoothstep(8,40,L));n2.mulAssign(smoothstep(35,105,L));n3.mulAssign(smoothstep(95,280,L));   // each sheet comes in softly, its light too: switched on at 95 m it drew a curved line into the sky above the park
  const wisps=n1.mul(.8).add(n2.mul(1.3)).add(n3.mul(1.2)).add(1);
  // and thicker ones that slide over the roofs, above eye level only, so the street stays easy to read
  const veil=smoothstep(.0,.20,n1).mul(smoothstep(.04,.22,V.y)).mul(smoothstep(14,28,L)).mul(1.1).add(smoothstep(-.02,.18,n2).mul(smoothstep(.0,.10,V.y)).mul(smoothstep(36,75,L)).mul(1.5)).mul(fogP.y.oneMinus()).mul(fogP.x.oneMinus()).mul(fogMix);
  const c=fogLight(V).mul(max(n1,0).mul(.16).add(max(n2,0).mul(.30)).add(max(n3,0).mul(.36)).add(.985)).toVar();   // wisps only ever add light: a dark patch in fog reads as smoke
  If(fogP.x.greaterThan(0),()=>{c.assign(mix(c,fogTop(V),fogP.x.mul(smoothstep(.06,-.01,V.y))))});
  o.assign(vec4(c,float(1).sub(exp(deep.mul(max(wisps,.25)).mul(fogP.y.mul(smoothstep(.05,.3,V.y)).mul(3).add(1)).add(veil).negate()))))});return o});

const scene=new THREE.Scene();let skyDome;
const viewDir=positionWorld.sub(cameraPosition), dist=length(viewDir);
// airU: air in the woods, thicker than over the street, dark in the shade, gold toward the sun. It layers the trunks. 0 in the open costs nothing
const airU=uniform(0);
// hazeU: how much haze lies between. 1 from the ground; high up, in the title's flights, one looks down through less of it
const hazeU=uniform(1),hazeTint=uniform(new THREE.Vector3(1,1,1));   // hazeTint: from high above the haze over the houses is a little rosier than the sky's edge
// offU: from the water (1, on land 0) the air over the city is thicker, from 300 m behind the water's edge on and full at 950 m: otherwise the bright hills swallow the outline of the front row and the woods stand in one plane. It lies low, the tower looks out of it
const offU=uniform(0);
// inside an If(airU > 0): the color o seen through the air of the woods. It thickens only over the first 420 m, for beyond stands no wood
const woodAir=(o,sky)=>{const L=viewDir.div(dist).toVar(),m=max(dot(normalize(L.mul(vec3(1,.5,1))),sunU),0).toVar(),air=mix(dayC.mul(vec3(.215,.208,.232)),sky.mul(vec3(1.08,.98,.94)),pow(m,3).mul(.90).add(.06));return mix(o,air,float(1).sub(exp(clamp(dist.sub(5),0,420).mul(airU).negate())))};
const haze=c=>{const sky=skyCol(normalize(viewDir.mul(vec3(1,.25,1)))).mul(hazeTint).toVar(),o=vec3(c).toVar();
  If(airU.greaterThan(0),()=>{o.assign(woodAir(o,sky))});
  o.assign(mix(o,sky.mul(.95),float(1).sub(exp(dist.mul(-.00026).mul(hazeU))).mul(exp(max(positionWorld.y,0).mul(-.004)))));
  If(offU.greaterThan(0),()=>{o.assign(mix(o,sky.mul(.92),smoothstep(1350,700,positionWorld.x.mul(D3[0]).add(positionWorld.z.mul(D3[1]))).mul(exp(max(positionWorld.y,0).mul(-.006))).mul(offU).mul(hazeU).mul(.75)))});
  return o};
scene.fogNode=Fn(()=>{const c=output.rgb.toVar();If(clearU.greaterThan(0),()=>{c.assign(mix(c,haze(output.rgb),clearU))});If(fogU.greaterThan(0),()=>{const s=fogSee(viewDir.div(dist),dist).toVar();c.assign(mix(c,s.rgb,s.a))});return vec4(c,output.a)})();
{const m=new THREE.MeshBasicNodeMaterial({side:THREE.BackSide,depthWrite:false,fog:false});const dr=level(normalize(positionLocal));
  const cu=dr.xz.div(max(dr.y,.02).add(.10)),puff=noi(cu.mul(vec2(.028,.10))).r.mul(.72).add(noi(cu.mul(vec2(.09,.26))).r.mul(.28)),cl=smoothstep(lowU.x,lowU.y,puff).mul(smoothstep(.015,.10,dr.y)).mul(smoothstep(.75,.25,dr.y)).mul(lowU.z);
  const s=max(dot(dr,sunU),0),lit=mix(mix(cloudU[0],cloudU[1],s),mix(cloudU[2],cloudU[3],s.mul(s)),smoothstep(.72,.50,puff));   // the thin edges catch the light, the thick middle stays in shade
  const disc=smoothstep(Math.cos(DISC*1.04*R),Math.cos(DISC*.96*R),dot(dr,sunU)).mul(vec3(1,.80,.50)).mul(14);
  // the week's own clouds: feathers far up, and on Wednesday a sheet of small ones that catches fire from below when the sun is gone. The moon, true to its phase
  const above=Fn(()=>{const c=skyFull(dr).toVar(),hot=mix(cloudU[2],cloudU[3],s.mul(s)).toVar(),cool=mix(cloudU[0],cloudU[1],s).toVar();
    If(lowU.w.greaterThan(.01).and(dr.y.greaterThan(.03)),()=>{const u=cu.x.mul(.42).add(cu.y.mul(.91)),v=cu.x.mul(.91).sub(cu.y.mul(.42)),bend=noi(cu.mul(.043)).r.sub(.5).toVar(),long=noi(vec2(u.mul(.016).add(bend.mul(.10)),v.mul(.105).add(bend.mul(.30)))).r,fine=noi(vec2(u.mul(.030).add(bend.mul(.2)),v.mul(.40).add(bend.mul(.8)))).r,thread=noi(vec2(u.mul(.052).add(bend.mul(.35)),v.mul(1.05).add(bend.mul(1.5)))).r,f=smoothstep(.52,.80,long.mul(.70).add(fine.mul(.34)).add(thread.sub(.5).mul(.16))).mul(smoothstep(.30,.66,thread).mul(.55).add(.55)).mul(smoothstep(.04,.20,dr.y)).mul(lowU.w);c.assign(mix(c,mix(cool,hot,.88),f.mul(.72)))});
    If(highU.greaterThan(.01).and(dr.y.greaterThan(.02)),()=>{const big=noi(cu.mul(vec2(.019,.031)).add(.37)).r.toVar(),cell=noi(cu.mul(vec2(.20,.31))).r.mul(.62).add(noi(cu.mul(vec2(.47,.70)).add(.2)).r.mul(.38)).toVar(),body=cell.mul(.66).add(big.mul(.52)).toVar(),f=smoothstep(.50,.72,body).mul(smoothstep(.36,.56,big)).mul(smoothstep(.02,.12,dr.y)).mul(highU);c.assign(mix(c,mix(hot,cool,smoothstep(.62,.86,body).mul(.62)),f.mul(.86)))});
    If(dot(dr,moonU).greaterThan(Math.cos(11*R)),()=>{const k=1/Math.sin(MOON*R),x=dot(dr,moonX).mul(k).toVar(),y=dot(dr,moonY).mul(k).toVar(),r2=x.mul(x).add(y.mul(y)).toVar(),r=pow(r2,.5).toVar(),N=moonX.mul(x).add(moonY.mul(y)).sub(moonU.mul(pow(max(float(1).sub(r2),0),.5))),day=smoothstep(-.05,.22,dot(N,sunU)),seas=smoothstep(.36,.60,noi(vec2(x,y).mul(.050).add(vec2(.31,.62))).r.mul(.7).add(noi(vec2(x,y).mul(.13).add(.4)).r.mul(.3))).mul(.36).add(.64);c.addAssign(moonC.mul(smoothstep(1.05,.93,r).mul(day).mul(seas).add(exp(max(r.sub(1),0).mul(-.62)).mul(.055)).add(exp(max(r.sub(1),0).mul(-.20)).mul(.016))))});
    return c})();
  const clear=mix(above,lit,cl).add(disc);
  // in fog the dome is simply very far away: 20 km inland, or as far as the deck reaches out to sea. Beyond its rim the evening burns on
  m.colorNode=Fn(()=>{const c=vec3(0).toVar();If(clearU.greaterThan(0),()=>{c.assign(clear)});If(fogU.greaterThan(0),()=>{const V=normalize(positionWorld.sub(cameraPosition)),rag=soft(vec2(dot(V.xz,N2).mul(.9),V.y.mul(3.1).add(windU.mul(.0003))),0),s=fogSee(V,min(min(float(20000),max(topU.y.sub(cameraPosition.y),20).div(max(V.y,.001))),fogP.w.mul(rag.mul(1.1).add(.45)).div(max(dot(V.xz,D2),.0002)))).toVar();
    const coin=smoothstep(Math.cos(DISC*1.05*R),Math.cos(DISC*.93*R),dot(dr,sunU)).mul(fogC[5]).mul(fogCoin);c.assign(mix(mix(s.rgb.mul(1.05),c,clearU),s.rgb.add(coin),s.a))});   // deep inside, thin spots show a little more light, never the black of a sky that was not computed
    return c})();const k=new THREE.Mesh(new THREE.SphereGeometry(9000,48,32),m);k.frustumCulled=false;k.renderOrder=-10;k.name='sky';k.userData={noAO:true,always:true};skyDome=k;scene.add(k)}   // it goes where the camera goes
const sun=new THREE.DirectionalLight(0xffb468,5.3);sun.castShadow=true;sun.shadow.mapSize.set(LIGHT?1024:2048,LIGHT?1024:2048);sun.shadow.normalBias=.05;sun.shadow.bias=-.0005;sun.shadow.radius=1.1;scene.add(sun,sun.target);
// bounce light: warm road below, pale haze above. A strong blue here is what turned every shaded house lavender
const fill=new THREE.HemisphereLight(0xffffff,0xffffff,1);if(!LIGHT)scene.add(fill);   // the light version has it in its table
// the reflection dome is the same sky with most of its color taken out and warm ground below the horizon, for the same reason
function neutralSky(){const s=new THREE.Scene(),m=new THREE.MeshBasicNodeMaterial({side:THREE.BackSide,fog:false}),dr=normalize(positionLocal),c=mix(skyCol(dr),fogLight(dr),fogU);
  m.colorNode=mix(mix(c,vec3(1.0,.93,.86).mul(dot(c,vec3(.32,.5,.18))),.68),vec3(.34,.25,.19).mul(dayC),smoothstep(.02,-.10,dr.y));s.add(new THREE.Mesh(new THREE.SphereGeometry(100,32,24),m));return s}
let sunFull=0;const setEvening=(()=>{const c=C(0);return at=>{let i=0;while(i<EVENING.length-2&&at<EVENING[i+1].at)i++;const A=rowOf(i),B=rowOf(i+1),w=weekOf(),k=clamp01((A.at-at)/(A.at-B.at)),num=n=>lerp(A[n],B[n],k),col=(u,a,b)=>u.set(a).lerp(c.set(b),k),el=at-DISC;
  sunAt(266.8-sunTurn.deg+.75*(4-el),el,SUN);sunAt(271.9-sunTurn.deg+.75*(4-el),Math.max(el+.8,1.6)+9*ss(-.35,-1.6,at),KEY);   // its true path leans north as it sinks
  skyU[0].forEach((u,j)=>col(u.value,A.to[j],B.to[j]));skyU[1].forEach((u,j)=>col(u.value,A.away[j],B.away[j]));cloudU.forEach((u,j)=>col(u.value,A.cloud[j],B.cloud[j]));{const hot=lerp(1,w.fire,ss(2.2,.2,at)*ss(-3.4,-1.8,at));if(hot!==1){cloudU[3].value.multiplyScalar(hot);cloudU[2].value.multiplyScalar(lerp(1,hot,.7));cloudU[1].value.multiplyScalar(lerp(1,hot,.35))}}
  lowU.value.set(...w.low,w.feather);highU.value=w.high;{const[right,up,fast]=w.moon,m=sunAt(95.72+right-.38*at,Math.max(up-fast*at,-8),moonU.value);moonX.value.set(-m.z,0,m.x).normalize();moonY.value.crossVectors(moonX.value,m).normalize();{const high=up-fast*at;moonC.value.set(0xffc27a).lerp(c.set(0xf6f0e2),ss(3,15,high)).multiplyScalar(lerp(.42,1.55,ss(5,-1.5,at)))}}
  col(sun.color,A.lamp,B.lamp);sun.intensity=num('power')*lerp(1,w.fire,ss(.8,-.6,at));sun.shadow.intensity=ss(-.7,.3,at);sunC.value.copy(sun.color).multiplyScalar(sun.intensity/5.3);glintC.value.copy(sun.color).multiplyScalar(Math.max(sun.intensity/5.3,1.05*ss(-.15,.45,at)*ss(8,2,at)));col(fill.color,A.fill,B.fill);col(fill.groundColor,A.ground,B.ground);fill.intensity=num('soft');{const late=ss(2.4,-.4,at);if(late>0){c.copy(cloudU[3].value).lerp(skyU[0][2].value,.45);c.multiplyScalar(lum(fill.color)/Math.max(lum(c),.001));fill.color.lerp(c,.34*late*Math.min(1.35,w.fire))}}dayC.value.copy(fill.color).multiplyScalar(fill.intensity);
  haloC.value.setRGB(...A.halo.map((x,j)=>lerp(x,B.halo[j],k)));nightU.value=num('night');scene.environmentIntensity=num('env');
  // [COPY] fog over it: the lamp of the sun fades, soft light from everywhere takes over, windows and street lamps come on early
  const f=fogNow.f,g=ss(.12,.9,f);fogNow.at=at;fogNow.g=g;if(!f)return;A.fog.forEach((x,j)=>col(fogC[j].value,x,B.fog[j]));
  sunFull=sun.intensity;fogC[0].value.lerp(skyU[0][1].value,.55*(1-g));fogC[1].value.lerp(skyU[1][1].value,.8*(1-g));fogC[2].value.lerp(skyU[0][2].value,.7*(1-g));fogCoin.value=.30*ss(1.2,3.5,at);
  fill.color.lerp(fogC[2].value,g);fill.groundColor.lerp(c.set(0x6f6a66),g);fill.intensity=lerp(fill.intensity,num('fogSoft'),g);scene.environmentIntensity=lerp(scene.environmentIntensity,num('fogEnv'),g);nightU.value+=.40*g}})();


// every frame, with the camera: its half of the sums, how thick, what is overhead. And how much of the sun gets through, by the same rule
const qv=new THREE.Vector3();
const placeFog=(p,t)=>{const f=fogNow.f;sun.shadow.autoUpdate=sun.intensity>0&&sun.shadow.intensity>0;clearU.value=1;if(!f){fogNow.k=fogK.value=0;sunThru.value=1;return}/* no fog left over: lamps and lanterns ask depthN() without asking first whether there is any, and with the last fog's numbers they blazed like the sun */const a=west(p),o=ss(...FOG.opens,a),top=topAt(a),h=p.y-liftAt(a);fogNow.k=fogK.value=Math.pow(f,1.8);
  fogA.value.set(a,p.y,h,0);fogB.value.set(rise(a,...FOG.opens),rise(h,...FOG.base),rise(p.y,...top),0);windU.value=t*FOG.wind;
  fogP.value.set(ss(top[1]-14,top[1]+16,p.y),o*ss(70,30,p.y)*fogNow.g,ss(top[1]-90,top[1]-10,p.y)*(1-ss(top[1]-10,top[1]+20,p.y)),Math.max(FOG.rim-a,300));
  clearU.value=1-ss(.8,1,f)*ss(FOG.opens[0],FOG.opens[0]-200,a)*ss(top[0]-20,top[0]-55,p.y);   // fades, so nothing jumps when the evening sky is finally skipped
  const far=Math.min(20000,fogP.value.w/Math.max(west(SUN)/Math.hypot(SUN.x,SUN.z),.0002)),q=qv.copy(p).addScaledVector(SUN,far);q.y=Math.max(q.y,p.y);sunThru.value=Math.exp(-fogDepth(p,q,far));
  sun.intensity=sunFull*sunThru.value;sunC.value.copy(sun.color).multiplyScalar(sun.intensity/5.3);sun.shadow.autoUpdate=sun.intensity>.03&&sun.shadow.intensity>0};   // no sun, no shadow map: that alone pays for the fog
// the sky as it is now, for glass and puddles: evening, fog, or on the way
const skyNow=Fn(([d])=>{const c=vec3(0).toVar();If(fogU.lessThan(1),()=>{c.assign(skyCol(d))});If(fogU.greaterThan(0),()=>{c.assign(mix(c,fogLight(d),fogMix))});return c});
// for lamps and glowing windows: how much of them comes through. A light carries further than a wall, so `far` is below 1
const clearTo=far=>Fn(()=>{const k=float(1).toVar();If(fogU.greaterThan(0),()=>{k.assign(exp(depthN(viewDir.div(dist),dist).mul(-far)))});return k})();

// a direction in the world, as materials want their normals
const toView=N=>normalize(cameraViewMatrix.mul(vec4(N,0)).xyz);
export {table,LOOM,loomU,loomK,loomY,level,lifted,setDay,dayStep,skyDay,WEEK,moonU,moonC,skyDome,toView,C,sunAt,DISC,SUN,KEY,sunU,sunC,dayC,haloC,glintC,nightU,skyU,cloudU,EVENING,skyCol,FOG,fogNow,fogDepth,west,fogU,fogMix,fogK,fogP,windU,sunThru,clearU,fogC,D2,N2,soft,fogLight,fogSee,depthN,scene,viewDir,dist,airU,hazeU,hazeTint,offU,woodAir,haze,sun,fill,neutralSky,setEvening,placeFog,skyNow,clearTo};
