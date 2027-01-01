/**
 * The last pass over a complete frame, with its water and snow. It shows the
 * frame as it is, maps it into an ordered four-stop palette that keeps the
 * natural direction of highlights, or holds its light to where ink reads.
 *
 * Holding moves the luminance alone, with a soft knee, and works in Oklab so
 * the hue stays. Darkening in light would drain the color, and lightening
 * toward white would fog it.
 *
 * What is on the pane comes as a layer of its own, and water is put out of
 * focus here. The two can be shown apart, for a pane that moves while the sky
 * beyond it does not. Each is then held by itself, and so is what they make
 * together: it is never lighter than the lighter, nor darker than the darker.
 */
export const tone = `#version 300 es
precision highp float;
uniform sampler2D sky, drops;
uniform float haze;
/** 0 for the sky and what is on the glass, 1 for the sky, 2 for the glass. */
uniform int part;
uniform bool glazed;
uniform vec3 colors[4];
uniform int mode;
uniform bool light;
uniform float limit, floorLight, amount;
uniform vec3 shade;
in vec2 uv;
out vec4 pixel;
const vec3 Y = vec3(.2126,.7152,.0722);

vec3 toLinear(vec3 c){ return mix(c/12.92, pow((c+.055)/1.055, vec3(2.4)), step(.04045, c)); }
vec3 toSrgb(vec3 c){ c = clamp(c, 0., 1.); return mix(c*12.92, 1.055*pow(c, vec3(1./2.4))-.055, step(.0031308, c)); }
vec3 cubeRoot(vec3 v){ return sign(v)*pow(abs(v), vec3(1./3.)); }
vec3 toLab(vec3 c){
	vec3 l = cubeRoot(vec3(
		dot(c, vec3(.4122214708, .5363325363, .0514459929)),
		dot(c, vec3(.2119034982, .6806995451, .1073969566)),
		dot(c, vec3(.0883024619, .2817188376, .6299787005))));
	return vec3(
		dot(l, vec3(.2104542553, .7936177850, -.0040720468)),
		dot(l, vec3(1.9779984951, -2.4285922050, .4505937099)),
		dot(l, vec3(.0259040371, .7827717662, -.8086757660)));
}
vec3 fromLab(vec3 c){
	vec3 l = vec3(
		c.x + .3963377774*c.y + .2158037573*c.z,
		c.x - .1055613458*c.y - .0638541728*c.z,
		c.x - .0894841775*c.y - 1.2914855480*c.z);
	l = l*l*l;
	return vec3(
		dot(l, vec3(4.0767416621, -3.3077115913, .2309699292)),
		dot(l, vec3(-1.2684380046, 2.6097574011, -.3413193965)),
		dot(l, vec3(-.0041960863, -.7034186147, 1.7076147010)));
}
// Bends x under a ceiling, leaving the lower half as it was.
float knee(float x, float top){
	float k = top*.5;
	return x < k ? x : k + (top-k)*(1.-exp(-(x-k)/(top-k)));
}
vec3 held(vec3 c){
	float l = dot(c, Y);
	float to = light ? min(l, knee(l, limit)) : max(l, 1.-knee(1.-l, 1.-limit));
	// Lifts the darkest part and hardly touches the rest.
	to = length(vec2(to, floorLight));
	to = mix(l, to, amount);
	vec3 lab = toLab(c);
	float was = pow(max(l, 1e-5), 1./3.), now = pow(max(to, 1e-5), 1./3.);
	// Near black there is no color to scale, so the lightness is set outright.
	float next = mix(now, lab.x*now/was, smoothstep(.002, .03, l));
	if(now < was){
		// A white cloud has no color to keep, and goes brown if what little it
		// has is kept. It takes the shade's color as it darkens.
		float vivid = smoothstep(.06, .14, length(lab.yz));
		// Held a little, a color keeps most of its chroma. Held far down for small
		// text, that much would glow, so it fades with the light instead.
		float keep = .55*min(1., limit/.12);
		lab.yz *= mix(now/was, 1., keep*vivid);
		lab.yz = mix(lab.yz, toLab(toLinear(shade)).yz, (1.-vivid)*min(1., (1.-now/was)*2.2));
	}
	return clamp(fromLab(vec3(next, lab.yz)), 0., 1.);
}
// A disc, as a lens blurs. Each tap reads a coarser copy, to fill the gaps.
vec4 droplets(){
	float lod = max(0., log2(haze*.5));
	vec2 texel = 1./vec2(textureSize(drops,0));
	vec4 sum = textureLod(drops, uv, lod);
	for(int i=0; i<20; i++){
		float angle = float(i)*2.39996, away = sqrt((float(i)+.5)/20.)*haze;
		sum += textureLod(drops, uv+vec2(cos(angle),sin(angle))*away*texel, lod);
	}
	return sum/21.;
}
void main(){
	vec3 c = texture(sky,uv).rgb;
	float a = 1.;
	if(glazed && part != 1){
		vec4 glass = haze > 0. ? droplets() : texture(drops,uv);
		if(part == 2){
			a = glass.a;
			c = glass.rgb/max(a,.001);
		} else c = c*(1.-glass.a)+glass.rgb;
	}
	if(mode == 0){ pixel = vec4(c*a,a); return; }
	if(mode == 2){
		vec3 was = toLinear(c);
		// A rim or a glint that is held gives up some of its color, and is made
		// up for in how much of the sky it covers. PRESENCE in hold.ts.
		float y = dot(was, Y);
		if(part == 2 && (light ? y > limit : y < limit)) a = 1.-pow(1.-a, mix(1., 3., amount));
		pixel = vec4(toSrgb(held(was))*a,a);
		return;
	}
	float t = dot(c,Y);
	if(dot(colors[0]-colors[3],Y) > 0.) t = 1.-t;
	float x = clamp(t,0.,1.)*3.;
	int i = min(2,int(x));
	pixel = vec4(mix(colors[i],colors[i+1],x-float(i))*a,a);
}`
