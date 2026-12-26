import { hardware, legends } from "./hardware";

const vertex = `
attribute vec3 position,normal,surface;
uniform vec3 angles;
uniform vec4 frame;
uniform float layer;
varying vec3 N,P,S,L;
mat2 rotate(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
vec3 turn(vec3 v){
 v.yz=rotate(angles.y)*v.yz;
 v.xz=rotate(angles.x)*v.xz;
 v.xy=rotate(angles.z)*v.xy;
 return v;
}
void main(){
 L=position;P=turn(position);N=turn(normal);S=surface;
 float w=1.-P.z*.145;
 gl_Position=vec4(frame.xy*w+P.xy*frame.zw,layer*w-P.z*.22,w);
}`;
const fragment = `
precision highp float;
varying vec3 N,P,S,L;
uniform sampler2D screen,draft,keys;
uniform float phone,power,question;
uniform vec2 pixel;
float strip(float d,float width){return exp(-d*d/(width*width));}
float boxDistance(vec2 p,vec2 size,float r){
 vec2 d=abs(p)-size+r;
 return length(max(d,0.))+min(max(d.x,d.y),0.)-r;
}
// Integrate over a projected pixel to keep fine dashboard text stable
// on non-power-of-two WebGL 1 textures without changing the source PNG.
vec3 samplePanel(sampler2D panel,vec2 uv){
 vec2 d=pixel*.25;
 return .25*(texture2D(panel,uv+d).rgb+texture2D(panel,uv-d).rgb+
             texture2D(panel,uv+vec2(d.x,-d.y)).rgb+texture2D(panel,uv+vec2(-d.x,d.y)).rgb);
}
void main(){
 vec3 n=normalize(N),eye=normalize(vec3(0.,0.,6.9)-P),r=reflect(-eye,n);
 float fresnel=pow(1.-clamp(abs(dot(n,eye)),0.,1.),5.);
 float band=r.x-.38*r.y;
 float key=strip(band+.48,.24)+.8*strip(band-.82,.13);
 float rim=strip(r.y+.65,.065)+strip(band+.96,.052);
 vec3 steel=vec3(.92,.95,1.);
 float glass=.013*key+.018*rim+.19*fresnel+.026*strip(band+.32,.105);
 if(S.z>1.5 && S.z<2.5){
   vec2 uv=S.xy;
   vec3 ui;
   if(phone>.5){
     ui=mix(samplePanel(screen,uv),samplePanel(draft,uv),question);
   }else{
     ui=samplePanel(screen,uv);
     // Cut the camera housing into the panel itself. Its shoulders join
     // the bezel and its lower edge stays inside the 64px menu bar.
     vec2 q=vec2(abs(uv.x-.5)*2940.,uv.y*1912.);
     if(q.x<150. && q.y<75.){
       float edge=boxDistance(q-vec2(0.,15.),vec2(126.,46.),14.);
       if(q.y<10.)edge=10.-length(vec2(min(q.x-136.,0.),q.y-10.));
       float aa=clamp(pixel.x*1470.,.5,6.);
       float lens=1.-smoothstep(8.-aa,8.+aa,length(q-vec2(0.,31.)));
       vec3 housing=vec3(.012,.014,.017)+lens*vec3(.022,.035,.054);
       ui=mix(housing,ui,smoothstep(-aa,aa,edge));
     }
   }
   gl_FragColor=vec4(ui*power+steel*glass,1.);
   return;
 }
 float grain=fract(sin(dot(L.xy+L.zz,vec2(1251.73,7812.7)))*43758.54)-.5;
 float skylight=.5+.5*dot(n,normalize(vec3(-.6,.9,.42)));
 float softbox=strip(r.y-.6+.32*r.x,.23);
 float reflection=.48*key+.78*rim+.54*softbox+.37*fresnel;
 float value=.082+.2*skylight+reflection+.028*grain;
 if(phone>.5){
   float edgeLight=strip(r.x+.75*r.y-.16,.21);
   value=.15+.32*skylight+.42*reflection+.25*edgeLight+.017*grain;
 }
 if(phone<.5 && L.y<-.63){
   // Contact shadow at the hinge and the two machined recesses.
   float hinge=smoothstep(.03,.78,L.z);
   float keyboard=boxDistance(L.xz-vec2(0.,.402),vec2(.865,.3345),.032);
   float pad=boxDistance(L.xz-vec2(0.,1.034),vec2(.4325,.2715),.035);
   value=(.17+.28*skylight+.52*reflection+.033*grain)
     *(.32+.68*hinge)*(.75+.25*smoothstep(0.,.025,abs(keyboard)))
     *(.83+.17*smoothstep(0.,.005,abs(pad)));
   value*=.78+.22*smoothstep(-1.,1.,L.x);
 }
 vec3 color=steel*value;
 if(S.z>.5)color=vec3(.012,.014,.017)+steel*glass;
 if(S.z>3.5){
   float radius=length(S.xy-.5);
   color=vec3(.025,.038,.057)+steel*(.11*strip(radius-.39,.037)+.15*key+
         .42*strip(length(S.xy-vec2(.33,.66)),.087));
 }
 if(S.z>4.5)color=steel*value*(.73+.27*smoothstep(.18,.34,length(fract(S.xy*vec2(11.,86.))-.5)));
 if(S.z>5.5)color=steel*(.94*value+.018);
 if(S.z>6.5)color=steel*(.1+.19*skylight+.18*reflection);
 if(S.z>7.5)color=steel*.84;
 if(S.z>9.5){
   float id=floor(S.z-9.5);
   vec2 atlas=(vec2(mod(id,16.),floor(id/16.))+S.xy)/vec2(16.,8.);
   float lip=smoothstep(.42,.5,max(abs(S.x-.5),abs(S.y-.5)));
   color=steel*(.052+.034*skylight+.024*key+.07*lip+.81*texture2D(keys,atlas).a);
 }
 gl_FragColor=vec4(color,1.);
}`;

export function buildReach(gl:WebGLRenderingContext,refresh:()=>void){
  const program=gl.createProgram()!;
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const){
    const shader=gl.createShader(type)!;
    gl.shaderSource(shader,src);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
    gl.deleteProgram(program);
    return null;
  }
  const meshes=[false,true].map(phone=>{
    const data=hardware(phone),buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,data.vertices,gl.STATIC_DRAW);
    const faces=gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,faces);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,data.indices,gl.STATIC_DRAW);
    return {buffer,faces,count:data.indices.length};
  });
  const attrs=["position","normal","surface"].map(key=>gl.getAttribLocation(program,key));
  const uniform=(key:string)=>gl.getUniformLocation(program,key);
  const frame=uniform("frame"),angles=uniform("angles"),layer=uniform("layer"),
    power=uniform("power"),question=uniform("question"),phone=uniform("phone");
  gl.useProgram(program);
  gl.uniform1i(uniform("screen"),0);
  gl.uniform1i(uniform("draft"),1);
  // Rasterize the key legends once. The atlas never enters the DOM.
  const atlas=document.createElement("canvas");
  atlas.width=512;
  atlas.height=256;
  const ctx=atlas.getContext("2d")!;
  ctx.textAlign="center";
  ctx.font="500 13px sans-serif";
  legends.forEach((row,j)=>row.forEach((label,i)=>ctx.fillText(label,i*32+16,j*32+21)));
  const keys=gl.createTexture();
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D,keys);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.uniform1i(uniform("keys"),2);
  gl.activeTexture(gl.TEXTURE0);
  const pixel=uniform("pixel");
  let loaded=0;
  const textures=["dashboard.png","IMG_6693.PNG","IMG_6694.PNG"].map(name=>{
    const image=new Image(),texture=gl.createTexture();
    image.onload=()=>{
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      for(const edge of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
        gl.texParameteri(gl.TEXTURE_2D,edge,gl.CLAMP_TO_EDGE);
      if(loaded>=0)loaded++;
      refresh();
    };
    image.onerror=()=>{loaded=-1;refresh();};
    image.src="/reach/"+name;
    return {image,texture};
  });
  return {
    get unavailable(){return loaded<0;},
    draw(w:number,h:number,offset:number,t:number,rtl:boolean){
      if(loaded<3)return;
      // Keep the instrument's color behind the hardware. Start a fresh depth
      // pass once for both opaque devices so they still occlude each other.
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(program);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D,textures[2]!.texture);
      gl.activeTexture(gl.TEXTURE0);
      const vertical=w/h<=1.1;
      const sign=rtl?-1:1;
      function pose(i:number,x:number,y:number,radius:number,yaw:number,pitch:number,roll:number,z:number,light:number){
        gl.bindTexture(gl.TEXTURE_2D,textures[i]!.texture);
        gl.bindBuffer(gl.ARRAY_BUFFER,meshes[i]!.buffer);
        attrs.forEach((a,j)=>{
          gl.enableVertexAttribArray(a);
          gl.vertexAttribPointer(a,3,gl.FLOAT,false,36,j*12);
        });
        gl.uniform4f(frame,sign*(2*x-1),1-2*(y+offset/h),radius*2/w,radius*2/h);
        gl.uniform3f(angles,yaw*sign,pitch,roll*sign);
        gl.uniform1f(layer,z);
        gl.uniform1f(phone,i);
        gl.uniform1f(power,light);
        const unit=w/(gl.drawingBufferWidth*radius);
        gl.uniform2f(pixel,unit/(i?.892:1.948),unit/(i?1.93:1.948*1912/2940));
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,meshes[i]!.faces);
        gl.drawElements(gl.TRIANGLES,meshes[i]!.count,gl.UNSIGNED_SHORT,0);
      }
      function ease(start:number,end:number){
        const p=Math.max(0,Math.min(1,(t-start)/(end-start)));
        return p*p*(3-2*p);
      }
      const open=ease(-.09,.22),push=ease(.15,.36),swap=ease(.32,.54),join=ease(.67,.92);
      // Keep the laptop behind the phone within the right edge, then
      // return both devices to their shared center for the final shot.
      const landscape=w<960 && h<520 && !vertical;
      const portrait=w<960 && vertical;
      const retreat=landscape?.14:.22;
      const size=vertical?Math.min(w*.372,h*.267):Math.min(w*.245,h*(landscape?.325:.386));
      pose(0, (vertical?.5:.668)-.09*(1-open)+retreat*swap-(vertical?.276:retreat+.205)*join,
        (vertical?.61:landscape?.57:.46)+.31*(1-open)-.075*swap+(vertical?.045:.15)*join,
        size*(.36+.64*open+.07*push-.57*swap+.36*join),
        1.49-1.22*open-.22*push-.74*swap+.89*join,
        .09+.16*open-.12*push+.11*swap-.04*join,
        -.18*(1-open)+.035*open-.035*push-.11*swap+.11*join,
        -.24+.41*swap-.41*join,ease(.045,.21)*(1-.79*swap+.79*join));
      const fly=ease(.325,.555);
      gl.uniform1f(question,ease(.575,.615));
      if(fly>0)pose(1,(vertical?.49:.66)+.45*(1-fly)+(portrait?.245:vertical?.283:.063)*join,
        (portrait?.625:vertical?.653:landscape?.585:.535)+.93*(1-fly)+(vertical?.064:.126)*join,
        Math.min(w*.405,h*(portrait?.265:vertical?.294:landscape?.33:.388))*(.48+.52*fly-(vertical?.29:.39)*join),
        -2.94+2.81*fly+.22*join,.14-.109*fly,-.37+.335*fly+.035*join,
        -.77,ease(.411,.535));
      attrs.forEach(a=>gl.disableVertexAttribArray(a));
    },
    destroy(){
      gl.deleteTexture(keys);
      textures.forEach(({image,texture})=>{image.onload=image.onerror=null;gl.deleteTexture(texture);});
      meshes.forEach(({buffer,faces})=>{gl.deleteBuffer(buffer);gl.deleteBuffer(faces);});
      gl.deleteProgram(program);
    }
  };
}
