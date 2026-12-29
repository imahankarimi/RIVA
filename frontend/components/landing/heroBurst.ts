import {
  InstancedBufferGeometry, Mesh, OrthographicCamera, Scene, ShaderMaterial,
  Vector2, Vector4, WebGLRenderer, WebGLRenderTarget,
} from "three";

// A single instanced surface. Each quad owns one contiguous patch of the
// live render. The same vertices leave the surface and round into a grain.
export function createBurst(limited: boolean) {
  const width = limited ? 184 : 304;
  const height = Math.round(width / 1.18);
  const target = new WebGLRenderTarget(width * 3, height * 3);
  const scene = new Scene();
  const uniforms = {
    picture: { value: target.texture },
    grid: { value: new Vector2(width, height) },
    source: { value: new Vector4() },
    diameter: { value: new Vector2() },
    gather: { value: 0 },
    scatter: { value: 0 },
    time: { value: 0 },
  };
  const geometry = new InstancedBufferGeometry();
  geometry.instanceCount = width * height;
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  const material = new ShaderMaterial({
    uniforms, transparent: true, premultipliedAlpha: true,
    depthTest: false, depthWrite: false,
    vertexShader: `
      uniform vec2 grid, diameter;
      uniform vec4 source;
      uniform float gather, scatter, time;
      varying vec2 coord, local;
      varying float rounding;

      // Stable per-cell directions and depth, independent of frame order.
      vec3 noise3(vec2 cell) {
        vec3 q = fract(cell.xyx * vec3(.1031,.1030,.0973));
        q += dot(q,q.yxz+33.33);
        return fract((q.xxy+q.yzz)*q.zyx);
      }
      void main() {
        vec2 cell = vec2(mod(float(gl_InstanceID),grid.x),floor(float(gl_InstanceID)/grid.x));
        vec2 center = (cell+.5)/grid;
        vec2 home = center*2.-1.;
        vec3 seed = noise3(cell+1.);
        local = vec2(float(gl_VertexID & 1),float(gl_VertexID >> 1))-.5;

        // A corrugated release front peels the outer filaments first, then
        // crosses the globe and cuts through the solid faces of the mark.
        float radius = length(home*vec2(1.18,1.));
        float ridge = .5+.5*sin(9.*home.y+4.*home.x+sin(11.*home.x));
        float delay = .24*(1.-smoothstep(.0,1.1,radius))+.07*ridge+.10*seed.z;
        float release = max(0.,scatter-delay)/(1.-delay);
        float flight = 1.48*release*(1.85-.85*release);
        rounding = smoothstep(0.,.046,flight);

        vec2 start = source.xy + home*source.zw;
        vec2 travel = (seed.xy-.5)*2.42-start;
        vec2 tangent = vec2(-travel.y,travel.x);
        vec2 p = start + travel*flight;
        p += tangent*(seed.z-.5)*.15*sin(3.14159*flight);
        // Subtle coherent drift only after detachment. No accumulated velocity.
        p += rounding*.006*vec2(sin(time*.65+home.y*5.),cos(time*.53+home.x*6.));
        // The dispersed field bends into fine channels above Connect Everything.
        // Leave the entire explosion untouched until it reaches full travel.
        float collect = smoothstep(.16*seed.z, .84+.16*seed.z, gather);
        float lane = floor(seed.y*7.)/6.-.5;
        float channel = -.38 + .29*p.x*p.x + .14*lane
                        + .065*sin(4.*p.x+lane*2.) + .012*(seed.z-.5);
        p.y = mix(p.y, channel, collect);
        float depth = mix(.62,1.36,seed.z)*(1.-.56*collect);
        vec2 size = mix(2.*source.zw/grid,diameter*depth,rounding);
        coord = center + local/grid*(1.-.86*rounding);
        gl_Position = vec4(p+local*size,0.,1.);
      }
    `,
    fragmentShader: `
      uniform sampler2D picture;
      varying vec2 coord, local;
      varying float rounding;
      void main() {
        vec4 texel = texture2D(picture,coord);
        float circle = 1.-smoothstep(.29,.5,length(local));
        gl_FragColor = texel*mix(1.,circle,rounding);
      }
    `,
  });
  const surface = new Mesh(geometry, material);
  surface.frustumCulled = false;
  scene.add(surface);
  let sampled = false;
  return {
    invalidate() { sampled = false; },
    render(renderer: WebGLRenderer, art: Scene, camera: OrthographicCamera,
           scatter: number, gather: number, time: number, source?: DOMRect) {
      if (!source) {
        sampled = false;
        renderer.render(art, camera);
        return;
      }
      const canvas = renderer.domElement;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      uniforms.gather.value = gather;
      uniforms.scatter.value = scatter;
      uniforms.time.value = time;
      uniforms.source.value.set((2*source.left+source.width)/w-1,
        1-(2*(source.top-canvas.getBoundingClientRect().top)+source.height)/h,
        source.width/w, source.height/h);
      const size = Math.min(3.3, Math.max(1.9, Math.sqrt(w*h)/370));
      uniforms.diameter.value.set(2*size/w, 2*size/h);
      // Once every patch has left, its pigment travels with it. Resume
      // sampling immediately on reversal, before any patch rejoins.
      if (!sampled || scatter < .46) {
        renderer.setRenderTarget(target);
        renderer.render(art,camera);
        renderer.setRenderTarget(null);
        sampled = true;
      }
      renderer.render(scene,camera);
    },
    dispose() {
      target.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}
