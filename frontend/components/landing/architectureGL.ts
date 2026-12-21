import { books, costs, invoices } from "./northstar";

export function ease(a:number,b:number,p:number){
  const t=Math.max(0,Math.min(1,(p-a)/(b-a)));
  return t*t*(3-2*t);
}

// Each bay occupies a quarter turn. The cross section includes two bevels
// so the rolled edges catch the same strip light throughout the orbit.
const vertex = `
attribute vec3 point, normal;
attribute vec2 finish;
uniform vec4 lens;
uniform vec2 frame;
varying vec3 N,P;
varying vec2 M;
mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
vec3 view(vec3 v){
 v.xz=turn(lens.x)*v.xz;
 v.yz=turn(lens.y)*v.yz;
 return v;
}
void main(){
 P=view(point-vec3(0.,.22,0.));
 N=view(normal); M=finish;
 float w=1.-P.z*.16;
 gl_Position=vec4((P.xy-vec2(lens.z,lens.w))*frame,-P.z*.24,w);
}`;
const fragment = `
precision highp float;
varying vec3 N,P;
varying vec2 M;
uniform vec3 navy,steel,paper;
void main(){
 vec3 n=normalize(N);
 vec3 eye=normalize(vec3(0.,0.,6.25)-P);
 vec3 r=reflect(-eye,n);
 float edge=pow(1.-abs(dot(eye,n)),3.);
 float key=max(0.,dot(n,normalize(vec3(-.6,.9,.4))));
 float window=pow(max(0.,1.-abs(r.x+.32*r.y-.28)),14.);
 float rim=pow(max(0.,1.-abs(r.x+.74)),24.);
 vec3 base=mix(navy,steel,min(1.,M.x*2.));
 base=mix(base,paper,max(0.,M.x*2.-1.));
 vec3 col=base*(.34+.49*key+.105*n.y)+steel*(.075+.1*r.y);
 col*=.85+.15*smoothstep(-.4,.4,P.y);
 col+=paper*(.35*window+.28*rim+.26*edge)*(.55+.45*abs(n.y));
 if(M.y<1.) col=mix(col,steel,.24)+paper*(.34*edge+.23*window);
 gl_FragColor=vec4(col,min(1.,M.y+.38*edge));
}`;

export function architecture(canvas:HTMLCanvasElement){
 const gl=canvas.getContext("webgl",{antialias:true,alpha:true});
 if(!gl)return;
 const program=gl.createProgram()!;
 for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const){
   const shader=gl.createShader(type)!;
   gl.shaderSource(shader,src);
   gl.compileShader(shader);
   gl.attachShader(program,shader);
   gl.deleteShader(shader);
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);return;}
 gl.useProgram(program);
 const uniform=(name:string)=>gl.getUniformLocation(program,name);
 const frame=uniform("frame"), lens=uniform("lens");
 const style=getComputedStyle(canvas);
 for(const [name,token] of [["navy","signal-500"],["steel","fin-neutral"],["paper","paper"]] as const){
   const rgb=style.getPropertyValue("--c-"+token).trim().split(/\s+/).map(Number);
   if((name==="paper" && rgb[0]!<100)||(name==="navy" && rgb[0]!>100)) rgb.splice(0,3,...style.getPropertyValue(name==="paper"?"--c-ink":"--c-paper").trim().split(/\s+/).map(Number));
   gl.uniform3fv(uniform(name),rgb.map(v=>v/255));
 }
 const buffer=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 for(const [name,size,offset] of [["point",3,0],["normal",3,12],["finish",2,24]] as const){
   const i=gl.getAttribLocation(program,name);
   gl.enableVertexAttribArray(i);
   gl.vertexAttribPointer(i,size,gl.FLOAT,false,32,offset);
 }
 gl.enable(gl.DEPTH_TEST);
 gl.enable(gl.BLEND);
 gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 const data=new Float32Array(600000);
 const pi=Math.PI,q=pi/2;
 function draw(p:number){
   const w=canvas.clientWidth,h=canvas.clientHeight;
   const d=Math.min(1.75,devicePixelRatio,2200/Math.max(w,h));
   if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
     canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
   }
   gl!.clear(gl!.COLOR_BUFFER_BIT|gl!.DEPTH_BUFFER_BIT);
   gl!.viewport(0,0,canvas.width,canvas.height);
   const step=(a:number,b:number)=>ease(a,b,p);
   const close=step(.66,.83);
   const inspect=step(.18,.34)-step(.63,.81);
   const yaw=-.48+.85*step(0,.27)+(pi-.37)*step(.19,.35)+(pi+.58)*step(.36,.5)-1.17*step(.51,.64)+.91*close;
   const pitch=.69-.23*inspect+.31*close;
   const scale=Math.min(w*.272,h*.36)*(1+.2*inspect+.18*close);
   gl!.uniform4f(lens,yaw,pitch,.18*(step(.39,.48)-2*step(.51,.62)+step(.63,.75)),-.08*inspect);
   gl!.uniform2f(frame,2*scale/w,2*scale/h);
   let count=0,x=0,z=0,y=0;
   function arc(inner:number,outer:number,start:number,end:number,base:number,height:number,tone:number,alpha=1){
     const n=Math.ceil((end-start)*24), bevel=Math.min(.009,height*.24,(outer-inner)*.2);
     function put(a:number,r:number,b:number,nr:number,ny:number,nt=0){
       const c=Math.cos(a),s=Math.sin(a);
       data[count++]=x+c*r;data[count++]=y+b;data[count++]=z+s*r;
       data[count++]=nr*c-nt*s;data[count++]=ny;data[count++]=nr*s+nt*c;
       data[count++]=tone;data[count++]=alpha;
     }
     function band(r:number,b:number,R:number,B:number,nr:number,ny:number){
       for(let j=0;j<n;j++){
         const a=start+(end-start)*j/n,A=start+(end-start)*(j+1)/n;
         put(a,r,b,nr,ny);put(A,r,b,nr,ny);put(A,R,B,nr,ny);
         put(a,r,b,nr,ny);put(A,R,B,nr,ny);put(a,R,B,nr,ny);
       }
     }
     const top=base+height,t=top-bevel;
     band(inner,base,inner,t,-1,0);
     band(outer,base,outer,t,1,0);
     band(inner,t,inner+bevel,top,-1,1);
     band(outer,t,outer-bevel,top,1,1);
     band(inner+bevel,top,outer-bevel,top,0,1);
     for(const a of [start,end]){
       const f=a===start?-1:1;
       put(a,inner,base,0,0,f);put(a,outer,base,0,0,f);put(a,outer,top,0,0,f);
       put(a,inner,base,0,0,f);put(a,inner,top,0,0,f);put(a,outer,top,0,0,f);
     }
   }
   const glass:(()=>void)[]=[];
   for(let i=0;i<4;i++){
     const a=pi+i*q+.009,b=pi+(i+1)*q-.009;
     const arrive=step(.027*i,.027*i+.105);
     const pair=i<2?step(.24,.35):step(.5,.63);
     const gap=.235-.16*pair-.075*close+.23*(1-arrive);
     x=(i===0||i===3?-1:1)*gap;
     z=(i<2?-1:1)*(.21*(1-close)+.17*(1-arrive));
     y=-.34*(1-arrive);
     const origin=[x,y,z] as const;
     glass.push(()=>{
       [x,y,z]=origin;
       arc(1.027,1.046,a,b,.018,.155,.62,.34);
     });
     arc(.34,1.02,a,b,-.12,.12,.17);
     arc(.355,1.01,a,b,0,.027,.85);
     arc(.36,.415,a,b,.027,.09+.1*close,.31);
     if(i===0){
       invoices.forEach(({open},j)=>{
         const level=.04+j*(.083+.035*(1-arrive));
         const sweep=.48+.51*step(.004*j,.1+.004*j);
         arc(.46,sweep,a,b,level,.056,open?.34:.86);
         arc(.54,.87,a+.04,b-.04,level+.056,.027,.09);
       });
     } else if(i===1){
       let angle=a;
       for(const [, ,amount] of costs){
         const end=angle+(b-a)*amount/books.expenses;
         const height=.15+.47*Math.sqrt(amount/books.expenses)*arrive;
         arc(.46,.99,angle,end-.012,.03,height,.24+amount/books.expenses*.8);
         arc(.46,.99,angle,end-.012,.03+height,.023,.95);
         angle=end;
       }
     } else if(i===2){
       for(const lane of [0,1]){
         const r=.46+lane*.28;
         arc(r,r+.24,a,b,.03,.13,.14);
         for(const edge of [r,r+.22])arc(edge,edge+.02,a,b,.16,.065,.88);
         const phase=(lane?-1:1)*step(.32,.68)*3;
         for(let j=-4;j<16;j++){
           const l=Math.max(0,(j+phase)/12),u=Math.min(1,(j+phase+.84)/12);
           if(u>l)arc(r+.035,r+.205,a+l*(b-a),a+u*(b-a),.16,.045,lane?.45:.94);
         }
       }
     } else {
       const balance=[books.receivable,books.closing,books.payable];
       balance.forEach((value,j)=>{
         const l=a+j*(b-a)/3,u=l+(b-a)/3-.018;
         const height=.12+.34*value/books.closing*arrive;
         arc(.5,.95,l,u,.03,height,.25);
         for(let k=0;k<8;k++)arc(.95,.99,l+k*.061,l+k*.061+.023,.03,height,.72);
         arc(.46,1,l,u,.03+height,.034,.95);
       });
       arc(.43,.48,a,b,.044,.27,.54);
     }
   }
   x=y=z=0;
   // The two halves of the central collar seat as the bays converge.
   for(const a of [0,pi]){
     z=(a===0?1:-1)*.21*(1-close);
     arc(.21,.332,a+.01,a+pi-.01,-.11,.12+.17*close,.68);
   }
   const solid=count/8;
   glass.forEach(build=>build());
   gl!.bufferData(gl!.ARRAY_BUFFER,data.subarray(0,count),gl!.DYNAMIC_DRAW);
   gl!.drawArrays(gl!.TRIANGLES,0,solid);
   gl!.depthMask(false);
   gl!.drawArrays(gl!.TRIANGLES,solid,count/8-solid);
   gl!.depthMask(true);
 }
 return {draw,destroy(){gl.deleteBuffer(buffer);gl.deleteProgram(program);}};
}
