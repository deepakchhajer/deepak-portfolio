const VERTEX = 'attribute vec2 a;varying vec2 at;void main(){at=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
const FRAGMENT = `precision highp float;
varying vec2 at;              // 0 to 1 from the bottom left.
uniform float time,strength;  // Seconds, and 1 for a full fire.
float dots(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(dots(i),dots(i+vec2(1.,0.)),f.x),mix(dots(i+vec2(0.,1.)),dots(i+1.),f.x),f.y);}
float layers(vec2 p){return noise(p)*.55+noise(p*2.1+7.)*.3+noise(p*4.3+3.)*.15;}
void main(){
  float up=at.y/strength;vec2 p=vec2(at.x-.5,up);
  p.x+=.07*up*up+(layers(vec2(p.x*3.,up*2.4-time*1.7))-.5)*.58*up;               // It leans with the wind, and its tongues curl.
  float wide=.37*pow(max(1.-up,0.),.62)*smoothstep(-.10,.16,up)+.001;
  float heat=1.-abs(p.x)/wide+(layers(vec2(p.x*7.,up*4.2-time*2.6))-.5)*1.5-up*.62+.10; // Hot in the middle and low down.
  heat*=step(up,1.)*smoothstep(0.,.05,at.y);
  vec3 color=vec3(.86,.20,.07);                                                    // Flat bands of colour, as in a drawing.
  color=mix(color,vec3(1.,.47,.10),smoothstep(.20,.25,heat));
  color=mix(color,vec3(1.,.76,.24),smoothstep(.46,.51,heat));
  color=mix(color,vec3(1.,.96,.74),smoothstep(.76,.82,heat));
  float solid=smoothstep(.02,.07,heat);
  gl_FragColor=vec4(color*solid,solid);
}`;

/** A small fire that never repeats itself. Returns { canvas, draw(seconds, strength) }, or null without WebGL. */
export function createFire(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); // One triangle that covers everything.
  const corner = gl.getAttribLocation(program, 'a'), time = gl.getUniformLocation(program, 'time'), power = gl.getUniformLocation(program, 'strength');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  return {
    canvas,
    draw(seconds, strength) {
      gl.uniform1f(time, seconds % 900);
      gl.uniform1f(power, strength);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
