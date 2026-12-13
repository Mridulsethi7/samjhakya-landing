// A soft, grainy field of warm light (Until's "something quietly waking up"): two slow blobs of
// signal orange and olive under film grain. Plain WebGL, one quad, paused when off-screen.
// `warmth` (0–1) shifts the light, so a section can drive it from scroll progress.
import { useEffect, useRef } from 'react';

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `
precision mediump float;
uniform vec2 uRes; uniform float uTime; uniform float uWarm; uniform float uDark;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
float blob(vec2 uv, vec2 c, float r){ float d = length(uv - c); return 1.0 - smoothstep(0.0, r, d); }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes.xy;
  vec2 a = vec2(uRes.x / uRes.y, 1.0);
  vec2 q = uv * a;
  float t = uTime * 0.06;
  vec2 c1 = vec2(0.62 * a.x + 0.10 * sin(t * 1.3), 0.46 + 0.10 * cos(t * 1.1));
  vec2 c2 = vec2(0.28 * a.x + 0.08 * cos(t * 0.9), 0.30 + 0.08 * sin(t * 1.7));
  vec2 c3 = vec2(0.80 * a.x + 0.06 * sin(t * 0.7), 0.82 + 0.05 * cos(t));
  vec3 paper = mix(vec3(0.949, 0.941, 0.922), vec3(0.071), uDark);
  vec3 orange = vec3(0.808, 0.345, 0.204);
  vec3 peach = vec3(0.910, 0.635, 0.522);
  vec3 olive = vec3(0.424, 0.471, 0.267);
  vec3 col = paper;
  col = mix(col, peach, blob(q, c1, 0.75) * (0.55 + 0.25 * uWarm));
  col = mix(col, orange, blob(q, c1 + vec2(0.04, -0.03), 0.42) * (0.35 + 0.45 * uWarm));
  col = mix(col, olive, blob(q, c2, 0.55) * (0.30 + 0.25 * (1.0 - uWarm)));
  col = mix(col, peach, blob(q, c3, 0.35) * 0.25);
  float g = hash(gl_FragCoord.xy + fract(uTime) * 91.0) - 0.5;
  col += g * 0.055;
  gl_FragColor = vec4(col, 1.0);
}`;

export default function GrainField({
  warmth = 0.5,
  warmthRef,
  dark = false,
  className = '',
}: {
  warmth?: number;
  /** scroll code can write warmth here every frame without re-rendering React */
  warmthRef?: { current: number };
  dark?: boolean;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const own = useRef(warmth);
  own.current = warmth;
  const warm = warmthRef ?? own;

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const fail = () => (el.dataset.fallback = 'true');
    const gl = el.getContext('webgl', { antialias: false, premultipliedAlpha: false, powerPreference: 'low-power' });
    if (!gl) {
      fail();
      return;
    }
    // a lost context would paint Chrome's broken-canvas icon: hide the canvas and keep the CSS light
    el.addEventListener('webglcontextlost', fail);
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      fail();
      return;
    }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(prog, 'uRes');
    const uTime = gl.getUniformLocation(prog, 'uTime');
    const uWarm = gl.getUniformLocation(prog, 'uWarm');
    const uDark = gl.getUniformLocation(prog, 'uDark');

    // render at reduced resolution: the field is soft by design, and grain hides the upscale
    const scale = Math.min(window.devicePixelRatio || 1, 1) * 0.6;
    const resize = () => {
      const w = Math.max(1, Math.floor(el.clientWidth * scale));
      const h = Math.max(1, Math.floor(el.clientHeight * scale));
      if (el.width !== w || el.height !== h) {
        el.width = w;
        el.height = h;
        gl.viewport(0, 0, w, h);
      }
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);
    let raf = 0;
    let shown = warm.current;
    const start = performance.now();
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (!visible) return;
      shown += (warm.current - shown) * 0.06;
      gl.uniform2f(uRes, el.width, el.height);
      gl.uniform1f(uTime, still ? 4 : (now - start) / 1000);
      gl.uniform1f(uWarm, shown);
      gl.uniform1f(uDark, dark ? 1 : 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      el.removeEventListener('webglcontextlost', fail);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [dark, warm]);

  return (
    <div aria-hidden className={`grain-field ${dark ? 'grain-field-dark' : ''} ${className}`}>
      <canvas ref={canvas} className="grain-canvas" />
    </div>
  );
}
