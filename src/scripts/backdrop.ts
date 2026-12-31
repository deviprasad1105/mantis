// One fullscreen fragment shader paints every fragrance's atmosphere and burns from one to the next along a gold edge.
const FS = `precision highp float;
uniform vec2 R; uniform float T, P, MA, MB; uniform vec3 JA, DA, GA, JB, DB, GB, GOLD; uniform vec2 M;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
vec3 world(float m,vec2 p,vec3 J,vec3 D,vec3 G){
  float t=T*.06; vec2 q=p-M*.03; float glow=exp(-dot(p*vec2(.95,.85),p*vec2(.95,.85))*1.9); vec3 c=D+G*glow*.54;
  if(m<.5){ vec2 w=q+vec2(fbm(q*1.1+t),fbm(q*1.1-t+4.))*1.3; float f=fbm(w*1.15+t*.4); float s=pow(1.-abs(sin(f*13.+w.x*1.5)),5.); c+=J*s*.34*(.35+glow)+G*f*.28; }
  else if(m<1.5){ c+=G*fbm(q*1.5+t)*.35; for(int i=0;i<9;i++){float k=float(i);vec2 o=vec2(sin(k*2.4+t*.7)*1.35,cos(k*1.7+t*.5)*.75);float r=.07+.13*h(vec2(k,3.));c+=J*smoothstep(r,r-.05,length(q-o))*.085;} }
  else if(m<2.5){ float f=fbm(vec2(q.x*.8-t*1.2,q.y*1.5)+fbm(q*1.2+t)*.7); c+=mix(G,vec3(.72,.76,.95),.35)*pow(f,2.)*1.1*smoothstep(1.2,-.9,p.y)+J*glow*.06;
    for(int i=0;i<4;i++){ float k=float(i),z=3.2+k*2.4; vec2 g=q*z+vec2(sin(T*.25+k*2.+q.y*1.3)*.35+k*3.7,T*(.5+k*.12)); vec2 id=floor(g),o=vec2(h(id+k),h(id+k+5.3))*.5+.25; float r=.05+.09*h(id+k+9.1); c+=vec3(.86,.89,1.)*smoothstep(r,0.,length(fract(g)-o))*step(.45,h(id+k+2.7))*(.42-k*.07); } }
  else if(m<3.5){ vec2 s=vec2(p.x*.55-.1,p.y-1.5); float a=atan(s.x,-s.y); float ray=pow(fbm(vec2(a*7.+t*1.2,t*.7)),2.2)*smoothstep(-1.1,1.,p.y); vec2 u=q*2.6; for(int i=0;i<4;i++){float k=float(i);u+=vec2(sin(u.y*1.5+T*.35+k),cos(u.x*1.4-T*.3+k*1.7))*.42;} float ca=pow(.5+.5*sin(u.x+u.y),7.); c+=J*ray*1.15+J*ca*.2*smoothstep(.7,-1.,p.y); }
  else if(m<4.5){ float f=fbm(vec2(q.x*.9-t*1.4,q.y*2.1)+fbm(q*1.4+t)*.8); c+=mix(G,vec3(.8,.9,.7),.3)*pow(f,2.)*1.15*smoothstep(1.1,-.9,p.y)+J*glow*.08; }
  else if(m<5.5){ vec2 u=vec2(q.x*1.7,q.y*.85-T*.07); u.x+=fbm(u*1.5+T*.03)*1.1; float f=fbm(u*1.9); float s=pow(1.-abs(2.*f-1.),6.); c+=mix(J,vec3(.75,.7,.66),.6)*s*.3*(.3+glow)+vec3(1.,.28,.05)*pow(fbm(q*2.+vec2(0.,-T*.12)),3.)*smoothstep(.1,-1.1,p.y)*1.1; }
  else if(m<6.5){ float f=fbm(q*vec2(.9,.45)+t*.35); float s=sin(q.x*5.5+f*8.); c+=G*(s*.5+.5)*.55*(.3+glow)+J*pow(max(s,0.),9.)*.2; }
  else { c+=G*fbm(q*1.2+t*.5)*.4+J*exp(-abs(p.y+.78)*5.)*.18; vec2 g=q*22.,i=floor(g); float s=h(i); if(s>.93){vec2 f=fract(g)-.5; c+=vec3(1.,.93,.75)*smoothstep(.13*fract(s*77.),0.,length(f))*(.55+.45*sin(T*1.4+s*400.));} }
  return c;
}
void main(){
  vec2 p=(gl_FragCoord.xy*2.-R)/R.y; vec3 c;
  if(P>=1.) c=world(MB,p,JB,DB,GB); else {
    float f=fbm(p*1.7+3.)*.75+length(p)*.17, e=P*1.45-.12; float k=smoothstep(e+.05,e-.01,f);
    c=mix(world(MA,p,JA,DA,GA),world(MB,p,JB,DB,GB),k); c+=GOLD*exp(-abs(f-e)*42.)*1.1*sin(P*3.1416); }
  c*=1.-.42*smoothstep(.7,2.1,length(p)); c+=(h(gl_FragCoord.xy+fract(T))-.5)*.016;
  gl_FragColor=vec4(c,1.);
}`;
export type Look = { mode: number; juice: string; deep: string; glow: string };
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

export function backdrop(cv: HTMLCanvasElement, first: Look) {
  const gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!gl) return { go() {}, look(_x: number, _y: number) {} };
  const sh = (t: number, s: string) => { const o = gl.createShader(t)!; gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram()!;
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
  gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(pr, n);
  const set = (s: 'A' | 'B', l: Look) => { gl.uniform1f(u('M' + s), l.mode); gl.uniform3fv(u('J' + s), rgb(l.juice)); gl.uniform3fv(u('D' + s), rgb(l.deep)); gl.uniform3fv(u('G' + s), rgb(l.glow)); };
  gl.uniform3fv(u('GOLD'), rgb(getComputedStyle(document.documentElement).getPropertyValue('--hi').trim()));
  const uT = u('T'), uP = u('P'), uM = u('M'), uR = u('R');
  let cur = first, p = 1, mx = 0, my = 0, tx = 0, ty = 0, on = true, raf = 0, last = 0, time = 20;
  set('A', first); set('B', first);
  const draw = (now: number) => {
    raf = 0; const gap = (now - last) / 1000, dt = Math.min(.06, gap); last = now; time += dt;
    if (p < 1) p = Math.min(1, p + Math.min(.4, gap) / 1.1); // real time, so slow machines still finish the change
    mx += (tx - mx) * .05; my += (ty - my) * .05;
    gl.uniform1f(uT, time); gl.uniform1f(uP, p < 1 ? p * p * (3 - 2 * p) : 1); gl.uniform2f(uM, mx, my); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!still) kick();
  };
  const kick = () => { if (!raf && on && !document.hidden) raf = requestAnimationFrame(draw); };
  const size = () => { const s = innerWidth > 900 ? .6 : .75; cv.width = Math.max(1, cv.clientWidth * s); cv.height = Math.max(1, cv.clientHeight * s); gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(uR, cv.width, cv.height); if (still) requestAnimationFrame(draw); };
  new ResizeObserver(size).observe(cv); size();
  new IntersectionObserver(([e]) => { on = e.isIntersecting; kick(); }).observe(cv);
  document.addEventListener('visibilitychange', kick);
  requestAnimationFrame(draw);
  return {
    go(l: Look) { set('A', cur); set('B', l); cur = l; p = still ? 1 : 0; if (still) requestAnimationFrame(draw); else kick(); },
    look(x: number, y: number) { tx = x; ty = y; },
  };
}
