// Outer and inner stations in the 202.819 × 147 RIVA SVG viewBox.
// The short crown spans two stations sharing a single inner apex.
const stations=[
  [70.84,146.999,98.37,119.471,0],
  [0,76.172,53.505,74.608,.25],
  [76.176,0,96.417,31.698,.46],
  [125.35,0,96.417,31.698,.54],
  [202.819,77.466,143.822,79.102,.75],
  [133.272,147,104.593,118.332,1]
] as const;

// Integrate each change of slope along the two SVG contours. Only the
// neighbourhood of a corner is rounded. The straight runs keep their ratio.
function liquidContours(){
  const slopes=stations.slice(1).map((end,i)=>{
    const start=stations[i]!;
    return [0,1,2,3].map(k=>(end[k]!-start[k]!)/(end[4]-start[4]));
  });
  const vector=(v:number[])=>"vec4("+v.map(n=>n.toFixed(7)).join(",")+")";
  return vector(stations[0].slice(0,4))+slopes.map((s,i)=>{
    const change=s.map((n,k)=>n-(slopes[i-1]?.[k]??0));
    const ramp=i===0?"u":`hinge(u-${stations[i]![4]},${i===1||i===4?".059":".048"})`;
    return "+"+vector(change)+"*"+ramp;
  }).join("");
}

// The three laminations of the SVG soften into one open, rounded section.
// Their material coordinates stay attached to the same vertices throughout.
const vertex = `
attribute vec3 source;
attribute vec3 strip;
attribute vec3 along;
attribute vec4 across;
uniform vec3 pose;
uniform float morph;
uniform vec4 view;
varying vec3 local, point, normal;
mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
// A rounded hinge blends adjacent SVG slopes without rounding away the crown.
float hinge(float x,float r){
  float t=clamp(x+r,0.,2.*r);
  return t*t/(4.*r)+max(x-r,0.);
}
vec3 surface(vec3 logo,vec3 band){
  // Roll the perimeter back at each cut end, retaining its diagonal face.
  float tip=1.-smoothstep(0.,.065,min(band.x,1.-band.x));
  float u=band.x+.018*tip*(1.-2.*band.x)*dot(band.yz,band.yz);
  vec4 edges=${liquidContours()};
  vec2 outer=(edges.xy-vec2(101.41,73.5))/vec2(102.,-102.);
  vec2 inner=(edges.zw-vec2(101.41,73.5))/vec2(102.,-102.);
  vec2 axis=.5*(outer+inner);
  vec2 span=.5*(outer-inner);
  float phase=pose.z-1.;
  float flow=sin(10.*u-1.42*phase);
  float swell=cos(6.*u+phase);
  float breath=sin(.86*phase);
  // Let the two arms exchange thickness while the negative space stays open.
  vec2 disk=band.yz*sqrt(max(vec2(.001),1.-.5*band.zy*band.zy));
  float pressure=.88+.12*cos(phase*.74);
  vec2 section=turn(.21*swell+.11*flow)*disk;
  vec2 xy=axis+span*section.x*(1.+pressure*(.09*flow+.075*swell));
  xy*=vec2(1.+.034*breath,1.-.042*breath);
  xy+=pressure*vec2(.029*flow-.018*axis.y,.037*swell+.024*flow*axis.x);
  float depth=.092*flow+.044*sin(14.*u+phase)+section.y*(.166-.023*swell);
  // The slot becomes a recessed seam along the same diagonal.
  float seam=band.y-.47-.05*flow;
  depth-=.042*smoothstep(.43,.5,u)*(1.-smoothstep(.66,.735,u))
          *exp(-20.*seam*seam)*smoothstep(.33,.9,band.z);
  vec3 p=mix(logo,vec3(xy,depth),morph);
  // Bank with the existing camera orbit without losing the mark edge-on.
  p.xz=turn(mix(pose.x,.54*sin(pose.x),morph))*p.xz;
  p.yz=turn(.08+.11*morph)*p.yz;
  p.xy=turn(pose.y)*p.xy;
  return p;
}
void main(){
  local=source;
  vec3 p=surface(source,strip);
  point=p;
  vec3 du=surface(source+vec3(along.xy,0.),strip+vec3(along.z,0.,0.))-p;
  vec3 dv=surface(source+across.xyz,strip+vec3(0.,across.w,across.z/3.))-p;
  vec3 area=cross(du,dv);
  normal=area/max(length(area),1.e-10);
  float w=1.-point.z*.105;
  gl_Position=vec4(point.xy*.88*view.zw+view.xy*w,-point.z*.72,w);
}`;
const fragment = `
#extension GL_OES_standard_derivatives : enable
precision highp float;
varying vec3 local, point, normal;
uniform float morph;
uniform vec3 ink,steel,paper;
uniform float exposure;
void main(){
  vec3 n=normalize(cross(dFdx(point),dFdy(point)));
  if(length(normal)>.5 && abs(dot(n,normalize(normal)))>.65){
    n=normalize(normal)*sign(dot(n,normal));
  }
  vec3 eye=normalize(vec3(0,0,9.52)-point);
  vec3 r=reflect(-eye,n);
  float h=r.y+.42*r.x-.24*r.z+.12*point.y;
  float blur=mix(.18,.086,morph);
  float key=smoothstep(.03,.85,n.y-.52*n.x+.39*n.z);
  float stripLight=1.-smoothstep(.105,.105+blur,abs(h-.46));
  float rim=1.-smoothstep(.018,.018+blur,abs(r.x+.25*r.z+.82));
  float gloss=stripLight*.69+rim*.88+.48*exp(-19.*abs(h+.63))+pow(1.-abs(dot(n,eye)),3.)*.72;
  float light=.21+.33*key+.14*h+gloss+.24*abs(n.z)*smoothstep(-.8,.9,point.y-.5*point.x);
  // Reflected softboxes and a second, refracted strip inside the meniscus.
  vec3 transmitted=refract(-eye,n,.69);
  float glint=exp(-32.*abs(transmitted.y-.42*transmitted.x+.13));
  float fresnel=pow(1.-clamp(dot(n,eye),0.,1.),3.);
  float liquid=.13+.21*key+.11*h+.72*gloss+.24*glint+.22*fresnel;
  light=mix(light,liquid,morph);
  // The cut in the crown follows the mark's material coordinates as it closes.
  vec2 q=local.xy*vec2(102,-102)+vec2(101.41,73.5);
  float slot=max(max(77.561-q.x,2.273-q.y),max(q.x+q.y-222.864,
                  max(q.x-q.y-84.642,68.68-q.x+q.y)));
  if(slot+12.*morph<0.)discard;
  float core=1.-smoothstep(.073,.086,abs(local.z));
  light=mix(light,.035+.15*key+.54*gloss,core*(1.-morph));
  vec3 color=mix(mix(ink,steel,clamp(light*2.,0.,1.)),paper,clamp(light*2.-1.,0.,1.));
  gl_FragColor=vec4(color,exposure);
}`;

function instrumentMesh(){
  const vertices:number[]=[], indices:number[]=[];
  const rows=48, corners=8, steps=22, cols=4*steps, stride=13;
  for(let layer=-1;layer<=1;layer++){
    const first=vertices.length/stride;
    for(let i=0;i<=5*rows;i++){
      const segment=Math.min(4,Math.floor(i/rows));
      const a=stations[segment]!,b=stations[segment+1]!;
      const at=(k:number)=>a[k]!+(b[k]!-a[k]!)*(i/rows-segment);
      for(let j=0;j<cols;j++){
        const quadrant=Math.floor(j/steps);
        const step=j%steps;
        const edge=Math.max(0,(step-corners+1)/(steps-corners+1));
        const angle=(quadrant+Math.min(1,step/(corners-1)))*Math.PI/2;
        const x=(quadrant===0||quadrant===3?1:-1)*(quadrant%2?1:1-2*edge);
        const z=(quadrant<2?1:-1)*(quadrant%2?1-2*edge:1);
        const f=.5+.476*x+.024*Math.cos(angle);
        const delta=(k:number)=>.001*(b[k]!-a[k]!);
        const radial=-.01*Math.sin(angle);
        vertices.push((at(2)+(at(0)-at(2))*f-101.41)/102,
          (73.5-at(3)-(at(1)-at(3))*f)/102,layer*.164+z*.067+.009*Math.sin(angle),
          at(4),2*f-1,(2*layer+.88*z+.12*Math.sin(angle))/3,
          (delta(2)*(1-f)+delta(0)*f)/102,-(delta(3)*(1-f)+delta(1)*f)/102,delta(4),
          radial*(at(0)-at(2))/40,-radial*(at(1)-at(3))/40,.01*Math.cos(angle),radial);
        const v=first+i*cols+j,next=first+i*cols+(j+1)%cols;
        if(i>0)indices.push(v-cols,next-cols,v,v,next-cols,next);
        if((i===0||i===5*rows)&&j>0&&j<cols-1)indices.push(first+i*cols,v,v+1);
      }
    }
  }
  return {vertices,indices};
}

export function buildInstrument(gl:WebGLRenderingContext) {
  if(!gl.getExtension("OES_standard_derivatives"))return null;
  const program=gl.createProgram()!;
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const){
    const shader=gl.createShader(type)!;
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const {vertices,indices}=instrumentMesh();
  const mesh=gl.createBuffer(), faces=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,mesh);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,faces);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
  const attributes=["source","strip","along","across"].map(name=>gl.getAttribLocation(program,name));
  gl.enable(gl.DEPTH_TEST);
  const uniform=(key:string)=>gl.getUniformLocation(program,key);
  gl.uniform3f(uniform("ink"),16/255,19/255,26/255);
  gl.uniform3f(uniform("steel"),126/255,147/255,167/255);
  gl.uniform3f(uniform("paper"),247/255,247/255,243/255);
  const morph=uniform("morph");
  const view=uniform("view");
  const pose=uniform("pose"),alpha=uniform("exposure");
  return {
    draw(yaw:number,roll:number,twist:number,progress:number,opacity:number,projection=[0,0,1,1]){
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER,mesh);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,faces);
      attributes.forEach((location,i)=>{
        gl.enableVertexAttribArray(location);
        gl.vertexAttribPointer(location,i===3?4:3,gl.FLOAT,false,52,i*12);
      });
      gl.uniform1f(morph,progress);
      gl.uniform4fv(view,projection);
      gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform3f(pose,yaw,roll,twist);
      gl.uniform1f(alpha,opacity);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    },
    destroy(){
      gl.deleteBuffer(mesh);
      gl.deleteBuffer(faces);
      gl.deleteProgram(program);
    }
  };
}
