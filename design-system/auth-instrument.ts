// A continuous fluted band, wound twice around a three-lobed centreline.
// The GPU turns the same parameter mesh into every pose in a single draw.
const vertex = `
attribute vec2 uv;
uniform mediump float time;
uniform float open, arrival, aspect;
uniform vec2 pointer;
varying vec3 normal, position;
varying vec2 surface;
mat2 turn(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
vec3 spine(float u) {
  float phase = u*3. + .24*sin(time*.27) + .36*open;
  float r = 1.05 + (.47 + open*.12)*cos(phase);
  return vec3(r*cos(2.*u), r*sin(2.*u), (.49 + .19*open)*sin(phase));
}
vec3 shape(vec2 p) {
  vec3 c = spine(p.x);
  vec3 tangent = normalize(spine(p.x+.001)-spine(p.x-.001));
  vec3 side = normalize(cross(tangent,vec3(0.,0.,1.)));
  vec3 up = cross(side,tangent);
  float twist = .6*sin(3.*p.x+time*.34) + open*.55 + .22;
  vec2 section = turn(twist)*vec2(.34*cos(p.y),.24*sin(p.y));
  vec3 v = c + side*section.x + up*section.y;
  v.xy = turn(-.43 + .12*sin(time*.22) + open*.45)*v.xy;
  v.xz = turn(.33*sin(time*.31)+pointer.x*.26+(1.-arrival)*.85)*v.xz;
  v.yz = turn(.35+.16*cos(time*.23)-pointer.y*.22-open*.29)*v.yz;
  return v;
}
void main() {
  vec3 v = shape(uv);
  vec3 du = shape(uv+vec2(.003,0.))-v;
  vec3 dv = shape(uv+vec2(0.,.003))-v;
  normal = normalize(cross(du,dv));
  position = v;
  surface = uv;
  float perspective = 5.4-v.z;
  vec2 fit = vec2(min(1.,1./aspect),min(1.,aspect));
  gl_Position = vec4(v.xy*2.52*fit,-v.z*.28,perspective);
}`;

const fragment = `
precision mediump float;
uniform float time;
varying vec3 normal,position;
varying vec2 surface;
float squared(float x) { return x*x; }
void main(){
  vec3 n=normalize(normal);
  vec3 eye=normalize(vec3(0.,0.,5.4)-position);
  if(dot(n,eye)<0.) n=-n;
  // Fine machined channels interrupt the reflection across the curved face.
  float flute=surface.y*25.+surface.x*2.;
  float groove=pow(.5+.5*cos(flute),7.);
  vec3 r=reflect(-eye,n);
  float shift=.11*sin(time*.38);
  float broad=exp(-3.2*squared(r.y-.52));
  float strip=exp(-80.*squared(r.y+.25*r.x-.46-shift));
  float side=exp(-38.*squared(r.x-.70+.20*r.z));
  float rim=pow(1.-abs(dot(n,eye)),2.8);
  vec3 steel=mix(vec3(.045,.072,.10),vec3(.39,.48,.56),broad);
  steel+=vec3(.58,.58,.54)*strip+vec3(.17,.23,.28)*side;
  steel*=1.-.55*groove;
  steel+=vec3(.22,.25,.28)*pow(.5+.5*cos(flute-.74),16.)*(.25+broad);
  steel+=vec3(.28,.33,.36)*rim;
  gl_FragColor=vec4(steel,1.);
}`;

export function createAuthSculpture(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true, powerPreference: "low-power" });
  if (!gl) return null;
  const program = gl.createProgram();
  if (!program) return null;
  const shaders: WebGLShader[] = [];
  const buffer = gl.createBuffer();
  const indices = gl.createBuffer();
  const dispose = () => {
    gl.deleteBuffer(buffer);
    gl.deleteBuffer(indices);
    gl.deleteProgram(program);
    shaders.forEach(shader => gl.deleteShader(shader));
  };
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type);
    if (!shader) { dispose(); return null; }
    shaders.push(shader);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) || !buffer || !indices) {
    if (process.env.NODE_ENV === "development") console.warn("Auth sculpture shader", gl.getProgramInfoLog(program), ...shaders.map(s => gl.getShaderInfoLog(s)));
    dispose();
    return null;
  }
  gl.useProgram(program);
  const rings = 168, sides = 48;
  const coordinates = [], triangles = [];
  for (let i=0; i<=rings; i++) {
    for (let j=0; j<=sides; j++) {
      coordinates.push(i/rings*2*Math.PI,j/sides*2*Math.PI);
      if (i<rings && j<sides) {
        const a=i*(sides+1)+j, b=a+sides+1;
        triangles.push(a,b,a+1,b,b+1,a+1);
      }
    }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(coordinates),gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(triangles),gl.STATIC_DRAW);
  const attribute=gl.getAttribLocation(program,"uv");
  gl.enableVertexAttribArray(attribute);
  gl.vertexAttribPointer(attribute,2,gl.FLOAT,false,0,0);
  const uniform=(name:string)=>gl.getUniformLocation(program,name);
  const time=uniform("time"), open=uniform("open"), pointer=uniform("pointer"), arrival=uniform("arrival"), aspect=uniform("aspect");
  gl.enable(gl.DEPTH_TEST);
  return {
    draw(seconds:number, openness:number, x:number, y:number, entrance:number) {
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(time,seconds);
      gl.uniform1f(open,openness);
      gl.uniform2f(pointer,x,y);
      gl.uniform1f(arrival,entrance);
      gl.uniform1f(aspect,canvas.width/canvas.height);
      gl.drawElements(gl.TRIANGLES,triangles.length,gl.UNSIGNED_SHORT,0);
    },
    dispose,
  };
}
