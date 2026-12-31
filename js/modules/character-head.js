// Turns the flat drawing of the head in 3D on the graphics card: each point gets a depth, and nearer points move further.
const WIDTH = 768, HEIGHT = 880;
const VERTEX = `attribute vec2 a;varying vec2 at;void main(){at=vec2(a.x*.5+.5,.5-a.y*.5)*vec2(${WIDTH}.,${HEIGHT}.)+vec2(238.,-40.);gl_Position=vec4(a,0.,1.);}`;
const FRAGMENT = `precision highp float;
varying vec2 at;
uniform sampler2D head,eyes;
uniform vec2 turn,gaze,shut; // Head turn in radians (right, up); how far the pupils move; how closed each eye is, 0 to 1.
uniform float tilt;          // Head tilt in radians.
// All places are pixels of the original drawing. The head picture starts at CORNER and has the two pupils in its own top left corner.
const vec2 SIZE=vec2(${WIDTH}.,${HEIGHT}.),CORNER=vec2(238.,-40.),MIDDLE=vec2(618.,426.),CHIN=vec2(618.,775.);
const vec2 LEFT=vec2(521.,436.),RIGHT=vec2(719.5,436.); // Where the pupils rest: a touch outside the middle of each eye, which looks straight ahead.
// The eye picture covers BOX. Its first 8 rows hold the curves of the lids; below them is the same place with the eyes painted over by skin, for a closed lid.
const vec4 BOX=vec4(462.,392.,318.,82.);
vec3 lids(float x){return texture2D(eyes,vec2((x-BOX.x)/BOX.z,4./90.)).rgb*70.+vec3(400.5,400.5,390.5);} // Heights of the upper lid, the lower lid and the top of the lashes.
float hill(vec2 p,vec2 top,vec2 wide){vec2 q=(p-top)/wide;return exp(-dot(q,q));}
float depth(vec2 p){
  vec2 q=(p-MIDDLE)/vec2(345.,460.);
  return 270.*(1.-dot(q,q))
    +60.*hill(p,vec2(618.,514.),vec2(45.,53.))                                          // nose
    +21.*exp(-pow((p.y-439.)/63.,2.))*smoothstep(276.,197.,abs(p.x-MIDDLE.x))           // glasses
    +34.*hill(p,vec2(610.,222.),vec2(224.,118.));                                       // fringe
}
vec4 pick(vec2 p){return texture2D(head,p/SIZE);}
void main(){
  vec2 p=at-CHIN;float c=cos(tilt),s=sin(tilt);
  p=mat2(c,-s,s,c)*p+CHIN;
  vec2 seen=p,sine=sin(turn),cosine=cos(turn);
  for(int i=0;i<9;i++)p=MIDDLE+(seen-MIDDLE-vec2(1.,-1.)*depth(p)*sine)/mix(vec2(1.),cosine,.6);
  vec2 t=p-CORNER;
  if(t.x<0.||t.y<0.||t.x>SIZE.x||t.y>SIZE.y||(t.x<132.&&t.y<64.)){gl_FragColor=vec4(0.);return;}
  vec4 color=pick(t);
  vec2 e=p-BOX.xy;
  if(e.x>2.&&e.y>2.&&e.x<BOX.z-2.&&e.y<BOX.w-2.){
    bool right=p.x>620.;
    float closed=right?shut.y:shut.x;
    vec3 lid=lids(p.x),slope=(lids(p.x+2.)-lids(p.x-2.))*.25;
    float edge=mix(lid.x,lid.y+1.3,closed),drop=edge-lid.x;                              // The upper lid comes down to the lower one.
    float above=clamp((edge-p.y)/length(vec2(1.,mix(slope.x,slope.y,closed)))+.5,0.,1.);
    float open=(1.-above)*clamp((lid.y-p.y)/length(vec2(1.,slope.y))+.5,0.,1.);
    vec2 look=gaze;look.x*=(right?look.x<0.:look.x>0.)?.3:1.15;                         // A pupil hardly moves towards the nose: that would look cross-eyed.
    vec2 pupil=p-(right?RIGHT:LEFT)-look+30.;
    if(pupil.x>1.&&pupil.y>1.&&pupil.x<59.&&pupil.y<59.){
      vec4 iris=pick(pupil+vec2(right?64.:0.,0.))*open;
      iris.rgb*=mix(.55,1.,smoothstep(-1.,8.,p.y-edge));                                 // Shade of the upper lid.
      color=iris+color*(1.-iris.a);
    }
    if(closed>.002){
      color.rgb*=mix(1.,mix(.78,1.,smoothstep(0.,6.,p.y-edge)),open);
      vec3 skin=texture2D(eyes,vec2(e.x,8.+e.y)/vec2(BOX.z,90.)).rgb,lash=pick(t-vec2(0.,drop)).rgb; // The lashes move with the lid.
      float band=smoothstep(lid.z-4.,lid.z-1.,p.y-drop)*mix(1.,smoothstep(1.,8.,lid.y-lid.x),closed); // They thin out towards the corners.
      color.rgb=mix(color.rgb,mix(skin,lash,band),above);
    }
  }
  color.rgb*=1.+turn.x*(p.x-MIDDLE.x)*-.00085+turn.y*(p.y-MIDDLE.y)*.00045; // The light stays where it is.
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
  const place = Object.fromEntries(['head', 'eyes', 'turn', 'gaze', 'shut', 'tilt'].map(name => [name, gl.getUniformLocation(program, name)]));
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
    /** Draws one moment. Left and right are as the visitor sees them. Returns false when the graphics card has dropped the picture. */
    draw({ turnX, turnY, gazeX, gazeY, shutLeft, shutRight, tilt }) {
      if (lost) return false;
      gl.uniform2f(place.turn, turnX, turnY);
      gl.uniform2f(place.gaze, gazeX, gazeY);
      gl.uniform2f(place.shut, shutLeft, shutRight);
      gl.uniform1f(place.tilt, tilt);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return true;
    },
  };
}
