const rm = matchMedia('(prefers-reduced-motion: reduce)');
let raf = 0;
/* heat: blurred lifter behind, fire inside the mark */
const HC=document.createElement('canvas'),HG=HC.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});
const HF=`precision highp float;uniform vec2 R;uniform vec4 V;uniform float t,ph,fl,md,mv,bl;uniform vec3 a,b,c,d;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,w=.5;for(int i=0;i<5;i++){s+=w*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;w*=.5;}return s;}
float sg(vec2 p,vec2 q,vec2 r,float w){vec2 u=p-q,v=r-q;return length(u-v*clamp(dot(u,v)/dot(v,v),0.,1.))-w;}
float mn(float x,float y){float k=.045,h=max(k-abs(x-y),0.)/k;return min(x,y)-h*h*k*.25;}
float fig(vec2 p,float k){float sw=.012*sin(ph*6.283);float x=abs(p.x-sw);vec2 q=vec2(x,p.y);
 float y=0.,kx=.13,ky=-.42,hy=.0,by;vec2 el,ha;
 if(mv<.5){float dip=.05*smoothstep(.0,.25,k)*(1.-smoothstep(.25,.6,k));y=-dip;by=mix(.30,.80,k)+y;ha=vec2(mix(.24,.27,k),by);el=vec2(mix(.25,.30,k),mix(.10,.55,k)+y);}
 else if(mv<1.5){y=mix(-.16,.18,k);by=.62;ha=vec2(.33,by);el=vec2(mix(.31,.36,k),mix(.36,.27,k));}
 else{y=mix(-.30,.0,k);by=.28+y;ha=vec2(.27,by);el=vec2(.30,.08+y);kx=mix(.27,.13,k);ky=mix(-.40,-.42,k);}
 vec2 hd=(p-vec2(sw+.012,.470+y))/vec2(.86,1.14);float o=length(hd)-.084;
 o=mn(o,sg(q,vec2(.0,.30+y),vec2(.0,.38+y),.036));o=mn(o,sg(q,vec2(.0,.262+y),vec2(.17,.215+y),.050));
 o=mn(o,sg(q,vec2(.075,.17+y),vec2(.040,-.04+y),.088));o=mn(o,length((q-vec2(.10,.15+y))/vec2(1.,1.15))-.092);
 o=mn(o,length(q-vec2(.215,.215+y))-.062);o=mn(o,sg(q,vec2(.215,.215+y),el,.047));o=mn(o,sg(q,el,ha,.036));
 vec2 kn=vec2(kx,ky+(mv>.5&&mv<1.5?y*.9:0.)),ft=mv>.5&&mv<1.5?vec2(.09,-.72+y*.7):vec2(.17,-.80);
 o=mn(o,sg(q,vec2(.085,-.10+y),mix(vec2(.085,-.10+y),kn,.6),.080));o=mn(o,sg(q,vec2(.085,-.10+y),kn,.064));o=mn(o,sg(q,kn,ft,.048));
 float ba=sg(q,vec2(0,by),vec2(mv>.5&&mv<1.5?.75:.56,by),.014);
 if(mv<.5||mv>1.5)ba=min(ba,sg(q,vec2(.50,by-.13),vec2(.50,by+.13),.035));
 return min(o,ba);}
float ez(float x){x=clamp(x,0.,1.);return x*x*(3.-2.*x);}
float kk(float p){p=fract(p);return p<.42?ez(p/.42):p<.55?1.:1.-ez((p-.55)/.45);}
void main(){vec2 f=gl_FragCoord.xy/R;
 if(md<.5){vec2 p=V.xy+(f-.5)*V.zw;float s=0.,l=0.,W=0.,j=h2(gl_FragCoord.xy*.731)*.7;p+=vec2(ns(p*2.2+t*.22)-.5,ns(p*2.2+9.-t*.18)-.5)*.07;
  for(int i=0;i<38;i++){float z=(float(i)+.5)/38.,an=float(i)*2.39996+j;vec2 o=vec2(cos(an),sin(an))*sqrt(z)*bl;float m=smoothstep(.030,-.030,fig(p+o,kk(ph-.10*fract(float(i)*.618))));float wt=1.-z*.55;s+=m*wt;l+=m*wt*(.5+.5*o.x/bl);W+=wt;}l=l/max(s,.001);s/=W;s=smoothstep(0.,.96,s);
  float g=fb(p*1.1+vec2(t*.05,-t*.04));vec3 col=mix(a,b,smoothstep(.15,.85,f.y*.75+(g-.5)*.9+.1));
  col=mix(col,mix(c*.55,c*1.18,smoothstep(.22,.80,l+(ns(p*vec2(5.,3.2)+vec2(t*.1,3.))-.5)*.75)),s);col=mix(col,d,s*(1.-s)*2.1*smoothstep(.30,.75,g+.12));gl_FragColor=vec4(col,1.);}
 else{vec2 p=vec2(f.x,f.y);float n=fb(p*vec2(4.,3.)+vec2(0.,-t*.6)),m=fb(p*vec2(8.,6.)+vec2(n*3.,-t*1.1));
  float e=smoothstep(.10,-.05,p.y-(fl*1.22-.11)+(n-.5)*.30);float q=clamp(m*1.05+(n-.45)*.8+.02,0.,1.);
  vec3 z=mix(vec3(.25,.03,.0),vec3(.93,.20,.02),smoothstep(.15,.42,q));z=mix(z,vec3(1.,.55,.10),smoothstep(.40,.62,q));z=mix(z,vec3(1.,.80,.36),smoothstep(.62,.88,q));
  gl_FragColor=vec4(mix(d,z,e),1.);}}`;
const HU={},HI=()=>{const sh=(t,s)=>{const o=HG.createShader(t);HG.shaderSource(o,s);HG.compileShader(o);if(!HG.getShaderParameter(o,HG.COMPILE_STATUS))console.error(HG.getShaderInfoLog(o));return o},P=HG.createProgram();HG.attachShader(P,sh(HG.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));HG.attachShader(P,sh(HG.FRAGMENT_SHADER,HF));HG.linkProgram(P);HG.useProgram(P);HG.bindBuffer(HG.ARRAY_BUFFER,HG.createBuffer());HG.bufferData(HG.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),HG.STATIC_DRAW);const l=HG.getAttribLocation(P,'p');HG.enableVertexAttribArray(l);HG.vertexAttribPointer(l,2,HG.FLOAT,false,0,0);['R','V','t','ph','fl','md','mv','bl','a','b','c','d'].forEach(k=>HU[k]=HG.getUniformLocation(P,k))};if(HG){HI();/* iOS can drop graphics memory in the background: set it up again and redraw */HC.addEventListener('webglcontextlost',e=>e.preventDefault());HC.addEventListener('webglcontextrestored',()=>{HI();app.querySelectorAll('canvas').forEach(c=>c.dn=0);clouds()})}
/* palettes: low, high, figure, edge */
const HP={amber:[[.93,.74,.40],[.91,.60,.33],[.27,.26,.27],[.74,.36,.26]],
 night:[[.02,.02,.03],[.10,.035,.02],[.80,.27,.09],[.16,.20,.32]],
 push:[[.10,.025,.015],[.34,.07,.02],[.95,.47,.17],[.55,.10,.05]],
 pull:[[.015,.03,.09],[.03,.09,.27],[.42,.62,.93],[.62,.27,.18]],
 legs:[[.05,.025,.09],[.17,.07,.29],[.77,.56,.88],[.75,.28,.25]],
 upper:[[.02,.055,.045],[.05,.18,.14],[.70,.80,.60],[.60,.36,.14]]};
const HM={push:0,pull:1,squat:2};
const GR=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),d=x.createImageData(256,256);for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=26}x.putImageData(d,0,0);return c})();
const hp=(w,h,md,o)=>{w=Math.max(2,Math.round(w));h=Math.max(2,Math.round(h));if(HC.width<w||HC.height<h){HC.width=Math.max(HC.width,w);HC.height=Math.max(HC.height,h)}HG.viewport(0,0,w,h);HG.uniform2f(HU.R,w,h);HG.uniform1f(HU.md,md);for(const k of['t','ph','fl','mv','bl'])HG.uniform1f(HU[k],o[k]||0);HG.uniform4fv(HU.V,o.V||[0,0,1,1]);['a','b','c','d'].forEach((k,i)=>HG.uniform3fv(HU[k],o.pal[i]));HG.drawArrays(HG.TRIANGLES,0,3);return[1,HC.height-h+1,w-2,h-2]};
const LP=LG.map(p=>new Path2D(p)),FP=new Path2D(FF),TC=document.createElement('canvas'),SC=document.createElement('canvas');
const drawHeat=(c,s)=>{const d=c.dataset,W=c.clientWidth,H=c.clientHeight;if(!W)return;const r=Math.min(3,devicePixelRatio||1);if(c.width!==Math.round(W*r)){c.width=W*r;c.height=H*r}const x=c.getContext('2d'),pal=HP[d.pal],z=+(d.z||1.9),per=+(d.per||3.4);
 const ph=(s/per+ +(d.o||0))%1,still=d.still,T=still?7:s;
 if(d.only){x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.width,c.height)}else if(!HG){x.fillStyle=`rgb(${pal[1].map(v=>v*255)})`;x.fillRect(0,0,c.width,c.height)}else{const asp=W/H,q=hp(W/2.5,H/2.5,0,{pal,t:T,ph:still?+still:ph,mv:HM[d.mv||'push'],bl:+(d.bl||.105),V:[+(d.x||0),+(d.y||0),z*asp,z]});x.imageSmoothingQuality='high';if(+(d.bl||.105)<.09)x.drawImage(HC,...q,0,0,c.width,c.height);else{const w=Math.max(2,q[2]>>1),h=Math.max(2,q[3]>>1),w2=Math.max(2,w>>1),h2=Math.max(2,h>>1);if(SC.width!==w+w2||SC.height!==h){SC.width=w+w2;SC.height=h}const y=SC.getContext('2d');y.imageSmoothingQuality='high';y.drawImage(HC,...q,0,0,w,h);y.drawImage(SC,0,0,w,h,w,0,w2,h2);x.drawImage(SC,w+.5,.5,w2-1,h2-1,0,0,c.width,c.height)}}
 if(!d.only){x.globalCompositeOperation='overlay';x.save();x.scale(r*.5,r*.5);const o=still?0:Math.floor(s*12);x.translate(-(o*67%256),-(o*131%256));x.fillStyle=x.createPattern(GR,'repeat');x.fillRect(0,0,W*2+256,H*2+256);x.restore();x.globalCompositeOperation='source-over'}
 if(d.mk){const m=+d.mk,at=(v,L)=>v>1?+v:(+v||.5)*L,mx=at(d.mx,W)-m/2,my=at(d.my,H)-m/2,E=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)},fl=d.fill==='rep'?E(s/1.5):(+d.fill)*E((s-.3)/1.6),k=d.lock?E((s-1.5)/.6):0,Q=Math.round(m*r);
  TC.width=TC.height=Q;const y=TC.getContext('2d');y.save();y.scale(Q/100,Q/100);y.fillStyle='#000';if(k===1)y.fill(FP);else{y.fill(LP[0]);y.translate(0,-SHF*k);y.fill(LP[1])}y.restore();y.globalCompositeOperation='source-in';
  if(HG)y.drawImage(HC,...hp(Q/1.5,Q/1.5,1,{pal:[pal[0],pal[1],pal[2],d.pal==='amber'?[.06,.05,.05]:[.05,.045,.05]],t:s,fl}),0,0,Q,Q);else{y.fillStyle='#F05A14';y.fillRect(0,0,Q,Q)}
  x.drawImage(TC,mx*r,my*r);
  if(d.line){x.save();x.translate(mx*r,my*r);x.scale(Q/100,Q/100);x.lineWidth=1.2/m*100;x.strokeStyle='rgba(255,255,255,.85)';if(k===1)x.stroke(FP);else{x.stroke(LP[0]);x.translate(0,-SHF*k);x.stroke(LP[1])}x.restore()}}
};
let hT={},hL=0;const heat=(o,cl='',st='')=>`<canvas class="${cl}" aria-hidden="true" style="display:block;${st}" ${Object.entries(o).map(([k,v])=>`data-${k}="${v}"`).join(' ')}></canvas>`;
/* Moves for ten seconds, eases to a stop, then costs nothing. Also holds still behind an open sheet. */
const settle=a=>a<10?a:10+(u=>(u-u*u/2)*3)(Math.min(1,(a-10)/3));
const clouds=()=>{cancelAnimationFrame(raf);const f=t=>{const cs=[...app.querySelectorAll('canvas')];if(!cs.length){hT={};return}let mv=0;if(t-hL>(app.querySelector('.spl')?14:31)||!hL){hL=t;const on={},dim=app.querySelector('.dim');cs.forEach(c=>{const id=c.dataset.id;on[id]=hT[id]||t;if(c.dn)return;const a=(t-on[id])/1000;if(c.dataset.still){c.dn=1;drawHeat(c,0);return}if(a>13||(dim&&!c.closest('.sheet')))c.dn=1;else mv=1;drawHeat(c,rm.matches?9.2:window.FORGE.ht!=null?window.FORGE.ht:settle(a))});hT=on}else mv=1;if(mv&&!rm.matches)raf=requestAnimationFrame(f)};hL=0;raf=requestAnimationFrame(f)};
