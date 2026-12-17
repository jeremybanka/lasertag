/** Map a complete frame, including the water and snow, into an ordered
 * four-stop palette. Preserve the natural direction of highlights. */
export const tone = `#version 300 es
precision highp float;
uniform sampler2D sky;
uniform vec3 colors[4];
uniform bool natural;
in vec2 uv;
out vec4 pixel;
void main(){
  vec3 c = texture(sky,uv).rgb;
  if(natural){pixel=vec4(c,1.);return;}
  vec3 weights=vec3(.2126,.7152,.0722);
  float t=dot(c,weights);
  if(dot(colors[0]-colors[3],weights)>0.) t=1.-t;
  float x=clamp(t,0.,1.)*3.;
  int i=min(2,int(x));
  pixel=vec4(mix(colors[i],colors[i+1],x-float(i)),1.);
}`
