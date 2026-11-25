(() => {
  "use strict";
  const tau = Math.PI * 2;
  const canvas = document.querySelector("#sculpture");
  const lab = document.querySelector("#lab");
  const motion = document.querySelector("#motion");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const forms = [
    { name: "三叶结", en: "TREFOIL KNOT", pitch: 0.8, yaw: -0.2, roll: -0.36, scale: 2.1, ribs: 148 },
    { name: "莫比乌斯带", en: "MÖBIUS STRIP", pitch: 0.91, yaw: -0.12, roll: 0.26, scale: 1.85, ribs: 134 },
    { name: "环面线圈", en: "TOROIDAL COIL", pitch: 0.96, yaw: 0.12, roll: -0.25, scale: 1.72, ribs: 170 }
  ];
  const add = (a,b) => a.map((n,i) => n+b[i]);
  const sub = (a,b) => a.map((n,i) => n-b[i]);
  const mul = (a,s) => a.map(n => n*s);
  const dot = (a,b) => a.reduce((s,n,i) => s+n*b[i],0);
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit = a => mul(a,1/(Math.hypot(...a)||1));
  function center(t,form) {
    const wind = form === 2 ? 12 : 3;
    const turn = form === 2 ? 1 : 2;
    const r = form === 2 ? 0.35 : 0.62;
    const ring = (form === 2 ? 1.4 : 1.18) + r*Math.cos(wind*t);
    return [ring*Math.cos(turn*t),ring*Math.sin(turn*t),r*Math.sin(wind*t)];
  }
  function ribbon(t,w) {
    const r = 1.36 + w*Math.cos(t/2);
    return [r*Math.cos(t),r*Math.sin(t),w*Math.sin(t/2)];
  }
  function createMesh(form, rows, cols) {
    const vertices = new Float32Array((rows+1)*(cols+1)*12);
    const indices = new Uint16Array(rows*cols*6);
    let vi=0, ii=0;
    for(let i=0;i<=rows;i++) {
      const u=i/rows, t=tau*u;
      const c=center(t,form);
      const tangent=unit(sub(center(t+.001,form),center(t-.001,form)));
      const radial=unit(cross(tangent,[0,0,1]));
      const axial=unit(cross(radial,tangent));
      for(let j=0;j<=cols;j++) {
        const v=j/cols, angle=tau*v;
        let normal=add(mul(radial,Math.cos(angle)),mul(axial,Math.sin(angle)));
        let position=add(c,mul(normal,form===2?.135:.375));
        let direction=tangent;
        if(form===1) {
          const w=(v-.5)*1.18;
          position=ribbon(t,w);
          direction=unit(sub(ribbon(t+.001,w),ribbon(t-.001,w)));
          normal=unit(cross(direction,sub(ribbon(t,w+.001),ribbon(t,w-.001))));
        }
        vertices.set([...position,...normal,...direction,u,v,form],vi);
        vi+=12;
        if(i<rows && j<cols){
          const a=i*(cols+1)+j,b=a+cols+1;
          indices.set([a,b,a+1,b,b+1,a+1],ii);
          ii+=6;
        }
      }
    }
    return { vertices,indices,rows,cols };
  }
  const vertexSource = `
    attribute vec3 position, normal, tangent, uv;
    uniform vec3 angles;
    uniform vec2 scale, origin;
    varying vec3 n, along, surface, point;
    vec3 rotate(vec3 p) {
      vec3 c=cos(angles),s=sin(angles);
      p=vec3(c.y*p.x+s.y*p.z,p.y,-s.y*p.x+c.y*p.z);
      p=vec3(p.x,c.x*p.y-s.x*p.z,s.x*p.y+c.x*p.z);
      return vec3(c.z*p.x-s.z*p.y,s.z*p.x+c.z*p.y,p.z);
    }
    void main() {
      point=rotate(position); n=rotate(normal); along=rotate(tangent); surface=uv;
      gl_Position=vec4((point.xy-origin)*scale,-point.z*.18,1.);
    }`;
  const fragmentSource = `
    precision highp float;
    varying vec3 n,along,surface,point;
    uniform float ribs;
    void main() {
      vec3 base=normalize(n);
      if(surface.z>.5 && surface.z<1.5 && base.z<0.) base=-base;
      float phase=surface.x*6.2831853*ribs;
      float edge=cos(phase);
      vec3 normal=normalize(base+normalize(along)*(.54*sin(phase)));
      vec3 lamp=normalize(vec3(-.52,.79,.61));
      float diffuse=max(0.,dot(normal,lamp));
      float spec=pow(max(0.,dot(normal,normalize(lamp+vec3(0.,0.,1.)))),17.);
      float rim=pow(1.-abs(base.z),3.);
      float fill=max(0.,dot(normal,normalize(vec3(.94,-.1,.45))));
      float light=.15+.65*diffuse+.19*fill+.34*spec+.17*rim;
      float groove=smoothstep(-.8,.28,edge);
      light*=mix(.23,1.,groove);
      light*=clamp(.89+.075*point.z,.72,1.);
      light+=.02*rim;
      gl_FragColor=vec4(vec3(min(light,1.)),1.);
    }`;
  function makeGpuRenderer(gl) {
    function shader(type,source) {
      const s=gl.createShader(type);
      gl.shaderSource(s,source);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error("Shader compilation failed");
      return s;
    }
    const program=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]]) gl.attachShader(program,shader(type,src));
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error("Shader link failed");
    gl.useProgram(program);
    const vertexBuffer=gl.createBuffer(), indexBuffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,vertexBuffer);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);
    ["position","normal","tangent","uv"].forEach((name,i) => {
      const a=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,48,i*12);
    });
    const angles=gl.getUniformLocation(program,"angles"), scale=gl.getUniformLocation(program,"scale"), ribs=gl.getUniformLocation(program,"ribs"),origin=gl.getUniformLocation(program,"origin");
    let count=0;
    gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
    return {
      setForm(i) {
        const mesh=createMesh(i,360,36);
        gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);
        gl.uniform1f(ribs,forms[i].ribs);count=mesh.indices.length;
      },
      draw(p,y,r,sx,sy,ox,oy) {
        gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        gl.uniform3f(angles,p,y,r);gl.uniform2f(scale,sx,sy);gl.uniform2f(origin,ox,oy);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
      }
    };
  }
  // The software renderer keeps the sculpture interactive when WebGL is unavailable.
  function makeSoftwareRenderer(surface) {
    const ctx=surface.getContext("2d");
    let mesh;
    return {
      setForm(i){mesh=createMesh(i,144,16)},
      draw(p,y,r,sx,sy,ox,oy){
        surface.width=canvas.width;surface.height=canvas.height;
        const w=surface.width,h=surface.height;
        const cx=Math.cos(p),cy=Math.cos(y),cz=Math.cos(r),ax=Math.sin(p),ay=Math.sin(y),az=Math.sin(r);
        function rotate(x,y0,z){
          const a=cy*x+ay*z,b=-ay*x+cy*z,c=cx*y0-ax*b;
          return [cz*a-az*c,az*a+cz*c,ax*y0+cx*b];
        }
        const pts=[], faces=[];
        for(let i=0;i<mesh.vertices.length;i+=12){
          const v=mesh.vertices,pos=rotate(v[i],v[i+1],v[i+2]),n=rotate(v[i+3],v[i+4],v[i+5]);
          if(formIndex===1 && n[2]<0) for(let k=0;k<3;k++) n[k]=-n[k];
          const lum=Math.max(29,Math.min(248,48+159*Math.max(0,-n[0]*.47+n[1]*.74+n[2]*.49)+30*Math.abs(n[0])));
          pts.push([(1+(pos[0]-ox)*sx)*w/2,(1-(pos[1]-oy)*sy)*h/2,pos[2],lum]);
        }
        for(let i=0;i<mesh.rows;i++) for(let j=0;j<mesh.cols;j++){
          const a=i*(mesh.cols+1)+j,b=a+mesh.cols+1,quad=[pts[a],pts[b],pts[b+1],pts[a+1]];
          faces.push([quad.reduce((sum,v)=>sum+v[2],0),quad]);
        }
        faces.sort((a,b)=>a[0]-b[0]);ctx.clearRect(0,0,w,h);
        for(const [,q] of faces){
          const lum=Math.round(q.reduce((sum,v)=>sum+v[3],0)/4);
          ctx.fillStyle="rgb("+[lum,lum,lum].join(",")+")";ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.7;
          ctx.beginPath();q.forEach((v,i)=>i?ctx.lineTo(v[0],v[1]):ctx.moveTo(v[0],v[1]));ctx.closePath();ctx.fill();ctx.stroke();
          ctx.lineWidth=Math.max(.7,w/650);ctx.strokeStyle="#1c1c1c";ctx.beginPath();ctx.moveTo(q[0][0],q[0][1]);ctx.lineTo(q[3][0],q[3][1]);ctx.stroke();
        }
      }
    };
  }
  let renderer;
  try {
    const gl=canvas.getContext("webgl",{alpha:true,antialias:true,powerPreference:"low-power"});
    if(gl) renderer=makeGpuRenderer(gl);
  } catch { /* Switch to the independent 2D surface below. */ }
  let software=false;
  function useSoftware(){
    const layer=document.createElement("canvas");
    layer.setAttribute("aria-hidden","true");
    layer.style.cssText="position:absolute;inset:0;pointer-events:none";
    canvas.after(layer);renderer=makeSoftwareRenderer(layer);software=true;
  }
  if(!renderer) useSoftware();
  let formIndex=0,pitch=0,yaw=0,roll=0,bounds;
  let paused=reduce.matches,visible=true,raf=0,last=0,drag=null;
  function paint(){
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height) return;
    const dpr=Math.min(devicePixelRatio||1,software?1.25:2);
    const w=Math.round(rect.width*dpr),h=Math.round(rect.height*dpr);
    if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h}
    const cp=Math.cos(pitch),sp=Math.sin(pitch),cy=Math.cos(yaw),sy=Math.sin(yaw),cr=Math.cos(roll),sr=Math.sin(roll);
    let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
    for(let i=0;i<bounds.length;i+=12){
      const x=cy*bounds[i]+sy*bounds[i+2],z=-sy*bounds[i]+cy*bounds[i+2];
      const y=cp*bounds[i+1]-sp*z;
      const rx=cr*x-sr*y,ry=sr*x+cr*y;
      left=Math.min(left,rx);right=Math.max(right,rx);bottom=Math.min(bottom,ry);top=Math.max(top,ry);
    }
    const fit=Math.min(.83*w/(right-left),.84*h/(top-bottom));
    renderer.draw(pitch,yaw,roll,2*fit/w,2*fit/h,(left+right)/2,(top+bottom)/2);
  }
  function frame(now) {
    raf=0;
    if(!visible||document.hidden||paused||drag) return;
    if(!last||now-last>=(software?65:32)){
      if(last) yaw+=Math.min(now-last,90)*.000085;
      last=now;paint();
    }
    raf=requestAnimationFrame(frame);
  }
  function schedule(){cancelAnimationFrame(raf);last=0;if(visible&&!document.hidden&&!paused&&!drag) raf=requestAnimationFrame(frame)}
  function setForm(i){
    formIndex=(i+forms.length)%forms.length;
    const f=forms[formIndex];pitch=f.pitch;yaw=f.yaw;roll=f.roll;
    bounds=createMesh(formIndex,72,8).vertices;
    renderer.setForm(formIndex);paint();schedule();
    document.querySelector("#figure-index").textContent="FIG. 0"+(formIndex+1);
    document.querySelector("#figure-name").textContent=f.name;
    document.querySelector("#figure-en").textContent=f.en;
  }
  function setPaused(value){
    paused=value;motion.setAttribute("aria-label",paused?"开始自动旋转":"暂停自动旋转");
    motion.querySelector("use").setAttribute("href",paused?"#play":"#pause");
    document.querySelector("#motion-word").textContent=paused?"PLAY":"LIVE";schedule();
  }
  document.querySelector("#prev-form").addEventListener("click",()=>setForm(formIndex-1));
  document.querySelector("#next-form").addEventListener("click",()=>setForm(formIndex+1));
  motion.addEventListener("click",()=>setPaused(!paused));
  canvas.addEventListener("pointerdown",e=>{
    if(e.button!==0||drag) return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);schedule();
  });
  canvas.addEventListener("pointermove",e=>{
    if(!drag||drag.id!==e.pointerId) return;
    yaw+=(e.clientX-drag.x)*.011;pitch+=(e.clientY-drag.y)*.01;
    drag.x=e.clientX;drag.y=e.clientY;paint();
  });
  canvas.addEventListener("lostpointercapture",()=>{drag=null;schedule()});
  canvas.addEventListener("keydown",e=>{
    const delta={ArrowLeft:[-.16,0],ArrowRight:[.16,0],ArrowUp:[0,-.16],ArrowDown:[0,.16]}[e.key];
    if(!delta) return;e.preventDefault();yaw+=delta[0];pitch+=delta[1];paint();
  });
  canvas.addEventListener("webglcontextlost",e=>{
    e.preventDefault();if(!software){useSoftware();renderer.setForm(formIndex);paint();schedule()}
  });
  new ResizeObserver(paint).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()}).observe(lab);
  document.addEventListener("visibilitychange",schedule);
  reduce.addEventListener("change",e=>setPaused(e.matches));
  setForm(0);setPaused(paused);
})();
