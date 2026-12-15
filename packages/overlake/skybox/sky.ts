export const screen = `#version 300 es
out vec2 uv;
void main() {
	uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
	gl_Position = vec4(uv * 2. - 1., 0., 1.);
}
`

export const common = `#version 300 es
precision highp float;
out vec4 color;
uniform vec2 size;
uniform int scene;
uniform float time;
uniform sampler2D randomMap;

#define rain (scene == 0)
#define snow (scene == 1)
#define dawn (scene == 2)
#define dusk (scene == 3)
float noise(vec2 p) {
	return textureLod(randomMap, (p + .5) / 256., 0.).r;
}
float grain() {
	return fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715)))) - .5;
}
vec2 wind(vec2 st) {
	float drift=(.26+.74*st.y)*sin(st.x*3.14159);
	st.x+=.028*sin(.071*time+st.y*1.8)*drift;
	return st;
}

`

export const sky =
	common +
	`
in vec2 uv;

float turbulence(vec2 p) {
	float sum = 0., weight = .48;
	for (int i=0; i<9; i++) {
		sum += (noise(p)-.5)*weight;
		p = mat2(1.63,1.21,-1.21,1.63)*p + 23.7;
		weight *= .565;
	}
	return sum;
}

// Look up through a deck of clouds. Projecting onto a horizontal plane
// compresses the distant billows into streaks toward the bottom of the frame.
float vapor(vec2 p) {
	vec2 flow = vec2(turbulence(p*.53),turbulence(p*.7+91.));
	return turbulence(p + flow*1.35) + .21*turbulence(p*3.7+flow*3.);
}
vec3 outside(vec2 st) {
	float aspect = size.x/size.y;
	// Frame the upper half of the atmosphere. The sun lights the clouds
	// from well below the bottom of the skylight.
	float h = .48+.52*st.y;
	vec2 d = vec2((st.x-(dawn ? .316 : .703))*aspect*.62,h-.235);
	float r = length(d);
	vec2 p = vec2((st.x-.5)*aspect*.76,1.) / (h+.08);
	p *= vec2(2.1,2.7);
	p += dawn ? vec2(31.7,19.2) : vec2(5.,2.7);
	float veil = vapor(p*.73);
	float cloud = vapor(p*1.68+23.);
	float high = turbulence(p*vec2(.81,2.65)+veil);
	vec3 sky;
	if (rain || snow) {
		float light = exp(-length((st-vec2(.64,.51))*vec2(1.9,2.5)));
		float cloudiness=veil*.72+cloud*.35+.105*high;
		if (rain) {
			vec3 blue=vec3(.305,.554,.68);
			vec3 silver=vec3(.749,.779,.803);
			sky=mix(silver,blue,smoothstep(.42,1.15,st.y));
			sky+=cloudiness*.216+.048*light-.236*(1.-smoothstep(-.1,.43,st.y));
		} else {
			float fog=.38+cloudiness+light*.38-.23*(st.y-.5);
			sky=mix(vec3(.165,.25,.395),vec3(.86,.945,1.),fog);
		}
	} else {
		vec3 zenith = dawn ? vec3(.175,.395,.625) : vec3(.085,.092,.265);
		vec3 mid = dawn ? vec3(.72,.665,.79) : vec3(.54,.29,.53);
		vec3 rose = dawn ? vec3(1.,.61,.625) : vec3(.995,.327,.39);
		vec3 fire = dawn ? vec3(1.,.745,.415) : vec3(1.,.53,.195);
		float above = .246+.785*st.y + .07*abs(d.x) + .028*high;
		sky = mix(fire,rose,smoothstep(.2,.43,above));
		sky = mix(sky,mid,smoothstep(.35,.63,above));
		sky = mix(sky,zenith,smoothstep(.47,1.04,above));
		float flare = exp(-r*3.9);
		sky += vec3(.35,.34,.19)*flare;
		sky += vec3(.16,.046,.018)*exp(-abs(d.y)*9.);
		// Lit cirrus above the more opaque deck.
		vec3 silk = mix(rose*1.28,vec3(1.,.6,.68), smoothstep(.55,.9,h));
		sky = mix(sky,silk,.52*smoothstep(.025,.35,high+.4*veil));
		float body = veil*.78 + cloud*.54 + high*.2 - (dawn ? .037 : .015);
		float a = smoothstep(-.072,.153,body);
		float edge = smoothstep(-.10,.065,body)-smoothstep(.04,.27,body);
		float shadow = smoothstep(.01,.28,body+.09*high);
		vec3 core = mix(mid*.64,zenith*.66,smoothstep(.3,.96,h));
		vec3 lit = mix(vec3(1.,.32,.305), vec3(1.,.77,.41), flare);
		lit += vec3(.27,.13,.19)*float(dawn);
		vec3 cloudColor = mix(lit,core,shadow*.82+.13);
		cloudColor += (high*.19+cloud*.11)+.32*lit*edge;
		sky = mix(sky,cloudColor,a*(dawn ? .75 : .93));
		sky += vec3(1.,.5,.12)*pow(flare,2.)*.78;
	}
	return sky;
}

void main() {
	color=vec4(outside(uv)+grain()*.006,1.);
}
`
