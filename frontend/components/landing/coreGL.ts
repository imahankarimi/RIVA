import { lanes } from "./northstar";
// One machined billet mesh, instanced with independent bearings and finishes.
// Coordinates run down the length of the machine (+Z). Camera and label
// projections use the same right/up/forward basis.
const vertex = `#version 300 es
layout(location=0) in vec3 corner;
layout(location=1) in vec3 face;
layout(location=2) in vec4 center;
layout(location=3) in vec4 size;
layout(location=4) in vec3 axis;
uniform mat3 view;
uniform vec3 eye;
uniform vec4 lens;
out vec3 normal,position;
flat out float finish;
void main(){
  vec3 d=size.xyz*.5;
  float r=min(.048,min(d.x,min(d.y,d.z))*.36);
  vec3 f=normalize(axis);
  vec3 a=normalize(cross(abs(f.y)>.99?vec3(1,0,0):vec3(0,1,0),f));
  vec3 b=cross(f,a);
  mat3 basis=mat3(a,b,f);
  float c=cos(size.w),s=sin(size.w);
  basis=basis*mat3(c,s,0,-s,c,0,0,0,1);
  position=center.xyz+basis*(corner*(d-r)+face*r);
  normal=basis*face;
  finish=center.w;
  vec3 q=view*(position-eye);
  gl_Position=vec4(q.xy*lens.xy+q.z*lens.zw,1.003*q.z-.16,q.z);
}`;
const fragment = `#version 300 es
precision highp float;
in vec3 normal,position;
flat in float finish;
uniform vec3 eye;
uniform float scan;
out vec4 color;
void main(){
  vec3 N=normalize(normal), V=normalize(eye-position);
  vec3 R=reflect(-V,N);
  vec3 ink=vec3(10,18,28)/255., steel=vec3(126,147,167)/255., white=vec3(238,241,244)/255.;
  float edge=pow(1.-abs(dot(N,V)),3.);
  float key=max(0.,dot(N,normalize(vec3(-.6,.9,-.45))));
  float strip=pow(max(0.,1.-abs(R.y+.32*R.x-.42)),12.);
  float rim=pow(max(0.,1.-abs(R.x-.72)),18.);
  float light=exp(-abs(position.z-scan)*.72);
  float ao=.58+.42*smoothstep(.0,2.4,max(abs(position.x),abs(position.y)));
  vec3 metal=mix(ink,steel,.10+finish*.64)*(.55+.97*key+.23*R.y);
  metal+=white*(.13+finish*.64)*(strip+rim+.5*edge);
  // Travelling softbox reflected across the brushed shoulders.
  float softbox=pow(max(0.,1.-abs(R.y-.26*R.z+.28)),8.);
  metal+=white*softbox*.34*finish;
  metal+=steel*(.14+.26*finish)*light;
  vec3 rgb=finish>1.5?mix(steel,white,finish-2.):metal*ao;
  float fog=smoothstep(11.,39.,length(position-eye));
  color=vec4(mix(rgb,ink,fog),finish<0.?.32:1.);
}`;

export function createCore(canvas:HTMLCanvasElement) {
  const context=canvas.getContext("webgl2",{alpha:true,antialias:true,powerPreference:"low-power"});
  if(!context) return null;
  const gl=context;
  const program=gl.createProgram()!;
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const){
    const shader=gl.createShader(type)!;
    gl.shaderSource(shader,src);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);return null;}
  gl.useProgram(program);
  const mesh:number[]=[];
  // Six planes with rolled edges, plus the eight corner caps.
  type V = [number,number,number];
  const unit=(i:number,k:number):V=>[i===0?k:0,i===1?k:0,i===2?k:0];
  const point=(v:V,n:V)=>mesh.push(...v,...n);
  const corners:V[]=[];
  for(const x of [-1,1]) for(const y of [-1,1]) for(const z of [-1,1]){
    const v:V=[x,y,z];
    corners.push(v);
    for(let i=0;i<3;i++)point(v,unit(i,v[i]!));
  }
  for(let i=0;i<3;i++) for(const sign of [-1,1]){
    const n=unit(i,sign);
    const quad=corners.filter(v=>v[i]===sign);
    for(const k of [0,1,2,2,1,3]) point(quad[k]!,n);
    const j=(i+1)%3;
    for(const t of [-1,1]){
      const [a,b]=quad.filter(v=>v[j]===t),m=unit(j,t);
      point(a!,n);point(a!,m);point(b!,n);
      point(b!,n);point(a!,m);point(b!,m);
    }
  }
  const shape=gl.createBuffer(),instances=gl.createBuffer();
  const data=new Float32Array(4096*11);
  gl.bindBuffer(gl.ARRAY_BUFFER,shape);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh),gl.STATIC_DRAW);
  for(let i=0;i<5;i++){
    if(i===2){
      gl.bindBuffer(gl.ARRAY_BUFFER,instances);
      gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
    }
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,i<2||i===4?3:4,gl.FLOAT,false,i<2?24:44,i<2?i*12:(i-2)*16);
    gl.vertexAttribDivisor(i,i<2?0:1);
  }
  const loc=(s:string)=>gl.getUniformLocation(program,s);
  const eye=loc("eye"),view=loc("view"),lens=loc("lens"),scan=loc("scan");
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  let count=0;
  function block(x:number,y:number,z:number,w:number,h:number,l:number,finish:number,angle=0,dx=0,dy=0,dz=1){
    const i=count++*11;
    data[i]=x;data[i+1]=y;data[i+2]=z;data[i+3]=finish;
    data[i+4]=w;data[i+5]=h;data[i+6]=l;data[i+7]=angle;
    data[i+8]=dx;data[i+9]=dy;data[i+10]=dz;
  }
  function link(a:V,b:V,width:number,finish:number){
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
    block(a[0]+x/2,a[1]+y/2,a[2]+z/2,width,width,Math.hypot(x,y,z),finish,0,x,y,z);
  }
  const marks=canvas.parentElement!.querySelectorAll<HTMLElement>("[data-lane]");
  const ease=(t:number)=>{
    const x=Math.min(1,Math.max(0,t));
    return x*x*(3-2*x);
  };
  function draw(t:number,rtl:boolean){
    const w=canvas.clientWidth,h=canvas.clientHeight,small=w<=900;
    const ratio=Math.min(devicePixelRatio,small?1.45:1.55,Math.sqrt(2350000/(w*h)));
    const width=Math.round(w*ratio),height=Math.round(h*ratio);
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
    gl.viewport(0,0,width,height);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    count=0;
    const entry=ease(t/1.6),gather=ease((t-2)/1.17),exit=ease((t-3.68)/.97);
    const z=-15+32*ease(t/3.65)+11*exit;
    const x=8.6*(1-entry)+.76*Math.sin(t*2.7)*entry*(1-gather);
    const y=5.8*(1-entry)+.62*Math.cos(t*3)*entry*(1-gather);
    const yaw=-Math.atan2(x,Math.max(6,19-10*entry)),pitch=-Math.atan2(y,20-10*entry);
    const c=Math.cos(yaw),s=Math.sin(yaw),u=Math.cos(pitch),v=Math.sin(pitch);
    const focal=small
      ? Math.min(h*.94,w*(1.22-.38*entry+.29*gather))
      : Math.min(h*1.04,w*.78)*(1-.23*gather);
    const cx=w*(small?.5:.5+(rtl?-1:1)*.16*entry),cy=h*(small?.47-.04*gather:.48);
    gl.uniform3f(eye,x,y,z);
    gl.uniformMatrix3fv(view,false,[c,-s*v,s*u,0,u,v,-s,-c*v,c*u]);
    gl.uniform4f(lens,2*focal/w,2*focal/h,cx*2/w-1,1-cy*2/h);
    gl.uniform1f(scan,Math.min(24,t*8-3));
    const labelWidths=Array.from(marks,el=>el.offsetWidth);
    function label(i:number,[a,b,d]:V){
      const depth=(a-x)*s*u+(b-y)*v+(d-z)*c*u;
      const left=cx+focal*((a-x)*c-(d-z)*s)/depth;
      const top=cy-focal*((b-y)*u-((a-x)*s+(d-z)*c)*v)/depth;
      const el=marks[i]!;
      el.style.left=Math.max(12,Math.min(w-labelWidths[i]!-12,left-(t<1.6&&i%2===0?labelWidths[i]!*.65:0)))+"px";
      el.style.top=top+"px";
      el.style.opacity=String(depth>.2?ease((t-2.28)/.55)*(1-ease((t-3.64)/.29)):0);
    }
    // Nested four-jaw registers. Each opens just ahead of the travelling
    // expense lanes. The last registers split apart to expose the tally.
    const sleeves:V[]=[];
    for(let k=0;k<8;k++){
      const depth=k*2.65;
      if(depth<z-4) continue;
      const open=ease((t-.48-k*.19)/.65);
      const release=ease((t-2.22-k*.06)/.83);
      for(let j=0;j<4;j++){
        const angle=j*Math.PI/2+(k%2?1:-1)*(.18*(1-open)+.36*release);
        const ca=Math.cos(angle),sa=Math.sin(angle);
        const r=2.58+.58*open+release*3.6;
        function part(a:number,b:number,d:number,W:number,H:number,L:number,m:number){
          block(ca*a-sa*(b+r),sa*a+ca*(b+r),depth+d,W,H,L,m,angle);
        }
        part(0,0,0,5.25,.78,1.42,.42);
        part(0,.63,0,4.52,.42,1.78,.76);
        part(0,-.46,0,4.8,.14,1.55,.93);
        part(0,-.56,0,4.54,.06,1.34,.12);
        part(0,.03,-.74,4.95,.55,.09,.08);
        for(const side of [-1,1]){
          part(side*2.42,.1,0,.42,1.13,1.64,.8);
          part(side*2.42,.11,-.86,.24,.68,.09,.16);
          part(side*2.42,.11,-.92,.1,.38,.04,2.4);
          part(side*1.52,-.65,0,.08,.08,2.66,2.15);
          part(side*1.27,.91,0,1.5,.15,1.2,.23);
          for(let q=0;q<7;q++)part(side*(.64+q*.21),1.05,0,.09,.22,1.08,.75);
        }
        // Alternating transfer combs and paired pressure plates.
        if(k%2===1){
          for(const side of [-1,1]){
            const shift=side*(.78+open*.62);
            part(shift,-.82,0,1.42,.58,1.28,.34);
            part(shift,-1.15,0,1.26,.08,1.14,.91);
            for(let f=-2;f<=2;f++)part(shift+f*.23,-1.21,0,.065,.05,.97,2.1+open*.5);
          }
        }
        for(let l=-8;l<=8;l++){
          const selected=ease((t-.44-k*.19-Math.abs(l)*.019)/.34);
          part(l*.235,.02,-.82,.14,.32,.11,.44+selected*.81);
          if(k%2===0)part(l*.235,-.7-selected*.16,.25,.16,.29,.45,.74);
        }
        if(k<7){
          part(0,.1,1.3,1.5,.42,1.44,.2);
          for(let a=-2;a<=2;a++)part(a*.26,.4,1.3,.09,.09,1.52,.82);
        }
        sleeves.push([-sa*(r+.3),ca*(r+.3),depth]);
      }
    }
    // Opposed indexing collars align the inlet with the sorter. Each
    // segmented rim turns just once, driven by its own pass of the scan.
    for(const depth of [3.95,9.25,14.55]){
      if(depth<z-2)continue;
      const lock=ease((t-.8-depth*.074)/.82);
      const radius=2.21+.53*lock+4.2*ease((t-2.23)/.86);
      for(let m=0;m<32;m++){
        const angle=(m+lock*3)*Math.PI/16;
        const a=Math.cos(angle),b=Math.sin(angle);
        block(radius*a,radius*b,depth,.34,.193*radius,.42,.78,angle);
        block((radius-.21)*a,(radius-.21)*b,depth,.08,.17*radius,.23,.27,angle);
        block(radius*a,radius*b,depth-.237,.17,.041,.045,m%4===0?2.97:.26,angle);
      }
    }
    // A continuous bus for each of the four categories. Feeder tracks bend
    // into the aperture, converge onto parallel rows, then fill to scale.
    const values=lanes;
    const total=Math.max(...values);
    for(let i=0;i<4;i++){
      const sx=i%2?1:-1,sy=i<2?1:-1;
      const row=(1.5-i)*1.24;
      const settle=ease((t-2.15-i*.065)/.83);
      const fill=ease((t-2.34-i*.045)/.56);
      const lift=(1-fill)*sy*.7;
      const output:V=[-2.65+exit*12*sx,row+lift,24];
      const route:V[]=[
        [sx*11,sy*4.6,-5],[sx*4.8,sy*3.45,-4],
        [sx*1.48,sy*1.48,-.9],[sx*1.48,sy*1.48,5],
        [sx*1.68,sy*1.22,10],
        [sx*1.65*(1-settle)-2.65*settle,sy*1.4*(1-settle)+row*settle,16.5],
        output
      ];
      for(let j=0;j<route.length-1;j++){
        const a=route[j]!,b=route[j+1]!;
        if(b[2]<z-2)continue;
        link(a,b,.094,.92);
        link([a[0],a[1]+.09,a[2]],[b[0],b[1]+.09,b[2]],.025,2.3);
        block(...a,.26,.26,.34,.86);
        for(let n=0;n<5;n++){
          const f=(t*1.94+i*.13+n*.2)%1;
          const pulse=ease(Math.min(f,1-f)*18);
          const pos:V=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f];
          block(...pos,.15*pulse,.15*pulse,.29*pulse,2.98,0,b[0]-a[0],b[1]-a[1],b[2]-a[2]);
        }
      }
      const length=5.3*values[i]!/total;
      const start=output[0];
      block(start+2.65,row+lift,24.22,5.3,.25,.24,.26);
      block(start+2.65,row+lift-.23,24.18,5.3,.045,.36,.78);
      for(let n=0;n<40;n++)block(start+n*.134,row+lift-.31,24.12,.016,n%5?.046:.105,.05,.97);
      block(start+length*fill/2,row+lift,24,Math.max(.01,length*fill),.27,.4,i===0?2.95:2.22);
      if(t>2.2 && t<4)label(i,[start,row+lift+.25,24]);
    }
    const opaque=count;
    sleeves.forEach(([a,b,d],i)=>block(a,b,d,i%2?1.86:4.34,i%2?4.34:1.86,1.98,-.05));
    // Upload once, then composite the translucent housings.
    gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,count*11);
    gl.drawArraysInstanced(gl.TRIANGLES,0,mesh.length/6,opaque);
    gl.depthMask(false);
    // Offset per-instance attributes to the transparent tail.
    for(let i=2;i<5;i++)gl.vertexAttribPointer(i,i===4?3:4,gl.FLOAT,false,44,opaque*44+(i-2)*16);
    gl.drawArraysInstanced(gl.TRIANGLES,0,mesh.length/6,count-opaque);
    for(let i=2;i<5;i++)gl.vertexAttribPointer(i,i===4?3:4,gl.FLOAT,false,44,(i-2)*16);
    gl.depthMask(true);
  }
  function lost(event:Event){
    event.preventDefault();
    canvas.closest("section")?.setAttribute("data-core-lost","");
    canvas.closest("section")?.setAttribute("data-static","");
  }
  canvas.addEventListener("webglcontextlost",lost);
  return {draw,destroy(){
    canvas.removeEventListener("webglcontextlost",lost);
    gl.deleteBuffer(instances);gl.deleteBuffer(shape);gl.deleteProgram(program);
  }};
}
