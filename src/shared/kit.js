// THE KIT: everything solid that is not a person or a plant is put together from flat pieces with a color and a material number per corner, and ends as a few merged meshes.
// Plain numbers, no three.js: it also runs in workers. shared/paint.js holds the one material that draws it and makes meshes from kit.pack().
// materials: 0 stucco, 1 glass, 2 painted wood or metal, 3 roof tile, 4 lamplight (4.0 to 4.3: earlier or later in the evening), 5 roof gravel, 6 cloth behind glass, 7 leaves and grass
import {lerp, clamp01, shade, blend, rnd, W, D3, N3, hex} from './frame.js';
export class Kit{constructor(root){this.p=[];this.n=[];this.c=[];this.m=[];this.i=[];this.halo=root?root.halo:{p:[],u:[],i:[],on:[],m:[]};this.glow=root?root.glow:{p:[],u:[],i:[]};this.card=root?root.card:{p:[],n:[],u:[],i:[]};this.sign=root?root.sign:{p:[],n:[],u:[],i:[]};if(!root)this.d=new Kit(this)}   // d: small parts (window bars, tiles, shrubs), hidden from afar
  get empty(){return!this.i.length}
  // A B C D run counterclockwise seen from outside; `top` tints C and D, for cheap painted-in shading.
  // The normal comes from the diagonals: two edges give a zero normal, so a black face, wherever two corners meet (the crown of an arch, the end of a bay)
  quad(A,B,C,D,col,mat=0,top=col){const k=this.p.length/3,ux=C[0]-A[0],uy=C[1]-A[1],uz=C[2]-A[2],vx=D[0]-B[0],vy=D[1]-B[1],vz=D[2]-B[2];let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=Math.hypot(x,y,z)||1;
    this.p.push(...A,...B,...C,...D);for(let q=0;q<4;q++){const c=q<2?col:top;this.n.push(x/l,y/l,z/l);this.c.push(c[0],c[1],c[2]);this.m.push(mat)}this.i.push(k,k+1,k+2,k,k+2,k+3)}
  // a shrub, or the green in a flower box: a dark uneven mound with leaves standing out of it on all sides; `top` colors some of them, so a bright one makes blossoms
  blob(o,rx,ry,rz,col,top=col,seed=1){const k=this.p.length/3,S=8,N=4,m=(rx+ry+rz)/3,L=this.d||this,n=Math.round(Math.max(22,Math.min(78,118*Math.sqrt(m)))),bright=top[0]+top[2]*.7>col[0]+col[1]+.16,inner=shade(col,.52);
    for(let i=0;i<n;i++){const a=i*2.39996+rnd(seed*3+i),se=lerp(-.12,1,(i+.5)/n),ce=Math.sqrt(Math.max(0,1-se*se)),c=Math.cos(a),s=Math.sin(a),q=.80+.26*rnd(seed*19+i*7),P=[o[0]+ce*c*rx*q,o[1]+se*ry*q,o[2]+ce*s*rz*q],flower=bright&&rnd(seed*23+i*5)<.42,l=Math.max(.04,Math.min(.15,m*.40*(.7+.7*rnd(seed*29+i*3))))*(flower?.62:1),w=l*(flower?.42:.27),up=.35+.9*rnd(seed*31+i),b=a+(rnd(seed*37+i)-.5)*1.7,ol=Math.hypot(1,up),A=[Math.cos(b)/ol,up/ol,Math.sin(b)/ol],T=[-Math.sin(b),(rnd(seed*41+i)-.5)*.7,Math.cos(b)],nx=ce*c*.75+A[0]*.1,ny=se*.75+.30,nz=ce*s*.75+A[2]*.1,nl=Math.hypot(nx,ny,nz),k0=L.p.length/3,t=.72+.62*rnd(seed*43+i*11),g=flower?shade(top,t):shade(bright?blend(col,[.30,.40,.12],.25*t):blend(col,top,rnd(seed*47+i)),t*1.05);
      for(const[u,v,z]of[[0,0,.55],[.52,-1,.95],[1,0,1.2],[.48,1,.95]]){L.p.push(P[0]+A[0]*l*u+T[0]*w*v,P[1]+A[1]*l*u+T[1]*w*v,P[2]+A[2]*l*u+T[2]*w*v);L.n.push(nx/nl,ny/nl,nz/nl);L.c.push(g[0]*z,g[1]*z,g[2]*z);L.m.push(7)}L.i.push(k0,k0+1,k0+2,k0,k0+2,k0+3)}
    rx*=.86;ry*=.86;rz*=.86;col=inner;top=shade(bright?col:top,.75);for(let j=0;j<=N;j++){const e=lerp(-.3,1.571,j/N),ce=Math.cos(e),se=Math.sin(e);for(let i=0;i<=S;i++){const t=(i%S)/S*6.283,q=.82+.36*rnd(seed*71+(i%S)*9+j*131),x=ce*Math.cos(t),z=ce*Math.sin(t);
      this.p.push(o[0]+x*rx*q,o[1]+se*ry*q,o[2]+z*rz*q);const l=Math.hypot(x/rx,se/ry,z/rz)||1;this.n.push(x/rx/l,se/ry/l,z/rz/l);this.c.push(...blend(col,top,clamp01(se)*rnd(seed*17+i*5+j)));this.m.push(7)}}
    for(let j=0;j<N;j++)for(let i=0;i<S;i++){const a=k+j*(S+1)+i;this.i.push(a,a+S+1,a+1,a+1,a+S+1,a+S+2)}}
  // a triangle fan or any list of triangles with one normal
  flat(P,I,n,col,mat=0){const k=this.p.length/3;for(const q of P){this.p.push(q[0],q[1],q[2]);this.n.push(n[0],n[1],n[2]);this.c.push(col[0],col[1],col[2]);this.m.push(mat)}for(const i of I)this.i.push(k+i)}
  /** typed arrays, 16 bytes a corner: places as shorts inside a box, colors as roots so that dark ones keep their steps. mat * 28 rides with the color */
  pack(){const n=this.p.length/3;if(!n)return null;const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<n*3;i++){const v=this.p[i],k=i%3;if(v<lo[k])lo[k]=v;if(v>hi[k])hi[k]=v}const mid=lo.map((v,k)=>(v+hi[k])/2),s=Math.max(...lo.map((v,k)=>(hi[k]-v)/2),.01)*1.0001,p=new Int16Array(n*4),N=new Int8Array(n*4),c=new Uint8Array(n*4);
    for(let i=0;i<n;i++){for(let k=0;k<3;k++){p[i*4+k]=Math.round((this.p[i*3+k]-mid[k])/s*32767);N[i*4+k]=Math.round(Math.max(-1,Math.min(1,this.n[i*3+k]))*127);c[i*4+k]=Math.round(Math.sqrt(Math.max(0,Math.min(2,this.c[i*3+k]))/2)*255)}c[i*4+3]=Math.min(255,Math.round(this.m[i]*28))}
    return{p,n:N,c,i:n<65536?Uint16Array.from(this.i):Uint32Array.from(this.i),mid,s}}}
// a wall frame: o = lower left corner seen from outside, r = to the right, n = outward; u right, y up, w out
export const frame=(o,r,n)=>({o,r,n,P:(u,y,w)=>[o[0]+r[0]*u+n[0]*w,o[1]+y,o[2]+r[2]*u+n[2]*w]});
export const bx=(K,F,u0,u1,y0,y1,w0,w1,c,m=0)=>{const P=F.P;K.quad(P(u0,y0,w1),P(u1,y0,w1),P(u1,y1,w1),P(u0,y1,w1),c,m);K.quad(P(u0,y1,w1),P(u1,y1,w1),P(u1,y1,w0),P(u0,y1,w0),c,m);K.quad(P(u1,y0,w1),P(u1,y0,w0),P(u1,y1,w0),P(u1,y1,w1),c,m);K.quad(P(u0,y0,w0),P(u0,y0,w1),P(u0,y1,w1),P(u0,y1,w0),c,m);K.quad(P(u0,y0,w0),P(u1,y0,w0),P(u1,y0,w1),P(u0,y0,w1),c,m)};
// wall with rectangular or arched holes {u0,u1,y0,y1,d(depth),arch}: splits along hole edges and skips the cells inside holes
export const grime=(c,y)=>shade(c,1-.26*Math.exp(-Math.max(y,0)/.55));   // walls darken toward the sidewalk
export function wall(K,F,U0,U1,Y0,Y1,holes,c){const P=F.P,us=[U0,U1],ys=[Y0,Y1,0,.6];for(const h of holes){us.push(h.u0,h.u1);ys.push(h.y0,h.y1)}
  const cut=(l,a,b)=>[...new Set(l.filter(x=>x>=a&&x<=b).map(x=>+x.toFixed(3)))].sort((x,y)=>x-y),u=cut(us,U0,U1),y=cut(ys,Y0,Y1);
  for(let j=0;j<y.length-1;j++){const my=(y[j]+y[j+1])/2,c0=grime(c,y[j]),c1=grime(c,y[j+1]);let run=null;   // neighboring cells in a row are joined
    for(let i=0;i<u.length;i++){const mu=i<u.length-1?(u[i]+u[i+1])/2:0,open=i===u.length-1||holes.some(h=>mu>h.u0&&mu<h.u1&&my>h.y0&&my<h.y1);if(open){if(run!==null&&u[i]>run)K.quad(P(run,y[j],0),P(u[i],y[j],0),P(u[i],y[j+1],0),P(run,y[j+1],0),c0,0,c1);run=null}else if(run===null)run=u[i]}}
  for(const h of holes){const d=-h.d,{u0,u1,y0}=h;let y1=h.y1,cr=shade(c,.88),cd=shade(c,h.d>.5?.5:.8);   // reveals get darker as they go in
    if(h.arch){const ra=(u1-u0)/2*h.arch,cu=(u0+u1)/2,ru=(u1-u0)/2,n=10,yb=y1-ra;let a=[u0,yb];for(let k=1;k<=n;k++){const t=Math.PI*(1-k/n),b=[cu+Math.cos(t)*ru,yb+Math.sin(t)*ra];K.quad(P(a[0],a[1],0),P(b[0],b[1],0),P(b[0],y1,0),P(a[0],y1,0),c);K.quad(P(a[0],a[1],d),P(b[0],b[1],d),P(b[0],b[1],0),P(a[0],a[1],0),cd,0,cr);a=b}y1=yb}
    else K.quad(P(u0,y1,d),P(u1,y1,d),P(u1,y1,0),P(u0,y1,0),cd,0,cr);
    K.quad(P(u0,y0,0),P(u0,y0,d),P(u0,y1,d),P(u0,y1,0),cr);K.quad(P(u1,y0,d),P(u1,y0,0),P(u1,y1,0),P(u1,y1,d),cr);K.quad(P(u0,y0,0),P(u1,y0,0),P(u1,y0,d),P(u0,y0,d),cr,0,cd)}}
// a round post
export const post=(K,F,r0,r1,y0,y1,c,m=0,n=6)=>{const P=F.P;for(let k=0;k<n;k++){const t=k/n*6.283,u=(k+1)/n*6.283;K.quad(P(Math.cos(u)*r0,y0,Math.sin(u)*r0),P(Math.cos(t)*r0,y0,Math.sin(t)*r0),P(Math.cos(t)*r1,y1,Math.sin(t)*r1),P(Math.cos(u)*r1,y1,Math.sin(u)*r1),c,m)}};
// a frame on the ground of the street: u west, y up, w north
export const at=(a,d,y)=>frame(W(a,d,y),[D3[0],0,D3[1]],[N3[0],0,N3[1]]);
// a frame anywhere in the world: th = compass angle (0 north, plus to the right). u to the right, w to the front
export const facing=(x,y,z,th)=>frame([x,y,z],[-Math.cos(th),0,-Math.sin(th)],[Math.sin(th),0,-Math.cos(th)]);
// soft pools of lamplight on walls (halo: only in fog) and small bright ones around lamps (glow)
export const halo=(K,F,u,y,w,r,on)=>{const V=K.halo,k=V.p.length/3;for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){V.p.push(...F.P(u+a*r,y+b*r,w));V.m.push(...F.P(u,y,w));V.u.push(a,b);V.on.push(on)}V.i.push(k,k+1,k+2,k,k+2,k+3)};
export const glow=(K,F,u,y,w,r)=>{const V=K.glow,k=V.p.length/3;for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){V.p.push(...F.P(u+a*r,y+b*r,w));V.u.push(a,b)}V.i.push(k,k+1,k+2,k,k+2,k+3)};
/** a lettered card from a picture (V = K.card: street names and STOP; V = K.sign: the shop signs of src/judah/signs.js): o = foot, r = right, n = toward the reader, half width, heights, corner places in the picture 0..1 */
export const card=(K,o,r,n,hw,y0,y1,u0,v0,u1,v1,V=K.card)=>{const k=V.p.length/3;for(const[a,y,u,v]of[[-hw,y0,u0,v1],[hw,y0,u1,v1],[hw,y1,u1,v0],[-hw,y1,u0,v0]]){V.p.push(o[0]+r[0]*a+n[0]*.012,o[1]+y,o[2]+r[2]*a+n[2]*.012);V.n.push(n[0],n[1],n[2]);V.u.push(u,1-v)}V.i.push(k,k+1,k+2,k,k+2,k+3)};
