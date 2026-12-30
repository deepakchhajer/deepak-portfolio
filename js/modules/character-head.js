// Turns the flat drawing of the head in 3D on the graphics card: each point gets a depth, and nearer points move further.
const WIDTH = 860, HEIGHT = 660;
const VERTEX = `attribute vec2 a;varying vec2 at;void main(){at=vec2(a.x*.5+.5,.5-a.y*.5)*vec2(${WIDTH}.,${HEIGHT}.);gl_Position=vec4(a,0.,1.);}`;
const FRAGMENT = `precision highp float;
varying vec2 at;
uniform sampler2D head,eyes;
uniform vec2 turn,gaze;   // Head turn in radians (right, up); how far the pupils move, in drawing pixels.
uniform float blink,tilt; // 0 open to 1 shut; head tilt in radians.
const vec2 SIZE=vec2(${WIDTH}.,${HEIGHT}.),MIDDLE=vec2(406.,345.),CHIN=vec2(406.,610.);
const vec4 BOX=vec4(462.,392.,318.,82.); // Where the eyes are in the original drawing.
float depth(vec2 p){
  vec2 q=p-MIDDLE;
  float d=205.*(1.-dot(q/vec2(262.,350.),q/vec2(262.,350.)));
  d+=46.*exp(-dot((p-vec2(406.,412.))/vec2(34.,40.),(p-vec2(406.,412.))/vec2(34.,40.)));  // nose
  d+=16.*exp(-pow((p.y-355.)/48.,2.))*smoothstep(210.,150.,abs(q.x));                      // glasses
  d+=26.*exp(-dot((p-vec2(400.,190.))/vec2(170.,90.),(p-vec2(400.,190.))/vec2(170.,90.))); // fringe
  return d;
}
vec4 pick(vec2 p){return texture2D(head,p/SIZE);}
void main(){
  vec2 p=at-CHIN;float c=cos(tilt),s=sin(tilt);
  p=mat2(c,-s,s,c)*p+CHIN;
  vec2 out_=p,sine=sin(turn),cosine=cos(turn);
  for(int i=0;i<9;i++)p=MIDDLE+(out_-MIDDLE-vec2(1.,-1.)*depth(p)*sine)/mix(vec2(1.),cosine,.6);
  if(p.x<0.||p.y<0.||p.x>SIZE.x||p.y>SIZE.y||(p.x<130.&&p.y<64.)){gl_FragColor=vec4(0.);return;}
  vec4 color=pick(p);
  vec2 o=(p-vec2(-64.,21.))/.76,e=(o-BOX.xy)/BOX.zw; // Back to the pixels of the original drawing.
  if(e.x>0.&&e.y>0.&&e.x<1.&&e.y<1.){
    vec3 data=texture2D(eyes,e).rgb;
    float right=step(620.,o.x);
    vec2 pupil=o-vec2(right>.5?709.:532.,436.)-gaze+30.;
    if(pupil.x>1.&&pupil.y>1.&&pupil.x<59.&&pupil.y<59.){
      vec4 iris=pick(pupil+vec2(right*64.,0.))*data.g;
      iris.rgb*=mix(1.,smoothstep(.12,.42,data.r),.55); // Shade of the upper lid.
      color=iris+color*(1.-iris.a);
    }
    if(blink>.01){
      float place=(data.r-.2)/.6,edge=mix(-.08,.96,blink),soft=.05;
      vec3 skin=mix(vec3(.885,.590,.385),vec3(.945,.665,.445),smoothstep(-.1,1.,place));
      float lid=data.b*smoothstep(edge+soft,edge-soft,place)*smoothstep(0.,.18,blink);
      color.rgb=mix(color.rgb,skin,lid);
      color.rgb=mix(color.rgb,vec3(.10,.06,.05),data.b*smoothstep(.13,.05,abs(place-edge))*smoothstep(0.,.18,blink));
    }
  }
  color.rgb*=1.+turn.x*(p.x-MIDDLE.x)*-.0011+turn.y*(p.y-MIDDLE.y)*.0006; // The light stays where it is.
  gl_FragColor=color;
}`;

/** Prepare the head. Returns { canvas, draw } or null when the browser has no WebGL. */
export function createHead(headPicture, eyePicture) {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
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
  const corner = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const place = Object.fromEntries(['head', 'eyes', 'turn', 'gaze', 'blink', 'tilt'].map(name => [name, gl.getUniformLocation(program, name)]));
  [headPicture, eyePicture].forEach((picture, unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, unit === 0);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, unit === 0 ? gl.BROWSER_DEFAULT_WEBGL : gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
  });
  gl.uniform1i(place.head, 0);
  gl.uniform1i(place.eyes, 1);
  let lost = false;
  canvas.addEventListener('webglcontextlost', () => { lost = true; });
  return {
    canvas,
    /** Draws one moment. Returns false when the graphics card has dropped the picture. */
    draw({ turnX, turnY, gazeX, gazeY, blink, tilt }) {
      if (lost) return false;
      gl.uniform2f(place.turn, turnX, turnY);
      gl.uniform2f(place.gaze, gazeX, gazeY);
      gl.uniform1f(place.blink, blink);
      gl.uniform1f(place.tilt, tilt);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return true;
    },
  };
}
