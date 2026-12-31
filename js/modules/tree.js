import { $ } from './dom.js';
import { skyLight } from './sky.js';
import { windForce } from './wind.js';

const PICTURE = 'assets/images/nature/sakura-tree.webp';
const VERTEX = 'attribute vec2 a;varying vec2 at;void main(){at=vec2(a.x*.5+.5,.5-a.y*.5)*1.12-.06;gl_Position=vec4(a,0.,1.);}';
const FRAGMENT = `precision highp float;
varying vec2 at;           // Place in the picture, 0 to 1 from the top left. The canvas is a little larger, so nothing is cut off.
uniform sampler2D tree;
uniform float time,gust,force; // Seconds, how hard the breeze blows right now (0 to 1), and how windy the day is (1 when calm).
uniform vec3 light;            // The colour of this hour.
float dots(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(dots(i),dots(i+vec2(1.,0.)),f.x),mix(dots(i+vec2(0.,1.)),dots(i+1.),f.x),f.y);}
void main(){
  float up=clamp((.92-at.y)/.8,0.,1.),crown=smoothstep(.84,.60,at.y);                  // The foot of the trunk stands still.
  float clump=noise(at*8.),blow=force*(.55+.45*sin(at.x*3.2+time*1.15)+1.2*gust);               // Every wave travels to the left.
  float wave=sin(at.x*19.+at.y*6.+time*3.1+clump*5.),flutter=sin(at.x*57.-at.y*41.+time*7.3+clump*11.);
  vec2 push=vec2(-.024*up*up*blow,.005*up*up*blow);                                     // The whole tree leans with the wind,
  push+=crown*(.6+.4*blow)*vec2(-.0074*wave-.0021*flutter,.0046*sin(at.x*15.+time*2.7+clump*6.)+.0016*flutter); // and its leaves wave.
  vec2 p=at-push;
  vec4 color=p.x<0.||p.y<0.||p.x>1.||p.y>1.?vec4(0.):texture2D(tree,p);
  color.rgb*=1.+crown*.075*(.6+.4*blow)*(wave*.7+flutter*.3);                           // Leaves catch the light as they turn.
  color.rgb*=light;
  gl_FragColor=color;
}`;

const breeze = garden => Math.exp(-(((garden.gust - garden.tree.x) / (garden.width * 0.22)) ** 2));

/** How far the tree leans at a place in its picture, in parts of the picture: the same sum as in the shader above. */
export const swayAt = (garden, x, y, now) => {
  if (!garden.moving) return [0, 0];
  const up = Math.max(0, Math.min(1, (0.92 - y) / 0.8)) ** 2, blow = windForce() * (0.55 + 0.45 * Math.sin(x * 3.2 + ((now / 1000) % 3600) * 1.15) + 1.2 * breeze(garden));
  return [-0.024 * up * blow, 0.005 * up * blow];
};

/** The sakura tree waves in the wind. Without WebGL the picture sways as a whole (nature.css). */
export function addTree(garden) {
  const holder = $('.hero-tree', garden.hero), canvas = document.createElement('canvas'), picture = new Image();
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'low-power' });
  let ready = false, places = null, size = 0;

  const build = () => {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); // One triangle that covers everything.
    const corner = gl.getAttribLocation(program, 'a');
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
    places = Object.fromEntries(['time', 'gust', 'force', 'light'].map(name => [name, gl.getUniformLocation(program, name)]));
    return true;
  };
  const draw = now => {
    if (!ready || !garden.tree) return;
    gl.uniform1f(places.time, (now / 1000) % 3600);
    gl.uniform1f(places.gust, breeze(garden));
    gl.uniform1f(places.force, windForce());
    gl.uniform3fv(places.light, skyLight());
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  /** The picture is shrunk to the size it is shown at first, so fine leaves do not flicker as they move. */
  const fit = () => {
    if (!ready || !garden.tree) return;
    const goal = Math.min(picture.naturalWidth, Math.round(garden.tree.wide * Math.min(devicePixelRatio || 1, 2)));
    if (goal === size) return;
    size = goal;
    const small = document.createElement('canvas'), ink = small.getContext('2d');
    small.width = small.height = size;
    ink.imageSmoothingQuality = 'high';
    ink.drawImage(picture, 0, 0, size, size);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, small);
    canvas.width = canvas.height = Math.round(size * 1.12);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  const simple = () => {
    ready = false;
    canvas.remove();
    holder.classList.remove('is-live');
    holder.classList.add('is-simple');
  };

  canvas.addEventListener('webglcontextlost', simple);
  picture.src = PICTURE;
  if (garden.moving) picture.decode().then(() => {
    if (!gl || !build()) return simple();
    ready = true;
    fit();
    draw(performance.now());
    holder.append(canvas);
    holder.classList.add('is-live');
  }).catch(simple);
  return { resize: () => { fit(); draw(performance.now()); }, step: (_, now) => draw(now) };
}
