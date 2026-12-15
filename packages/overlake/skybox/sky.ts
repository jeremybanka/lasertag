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
uniform bool landscape;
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
uniform float time;
vec2 wind(vec2 st) {
	// The upper winds shift independently from the ridges and solar disc.
	float drift=smoothstep(.38,.83,st.y)*sin(st.x*3.14159);
	st.x+=.028*sin(.071*time+st.y*1.8)*drift;
	return st;
}
vec2 sun() {
	return dawn ? vec2(.316,.302) : vec2(.703,.268);
}
`

export const sky =
	common +
	`
in vec2 uv;
uniform sampler2D land;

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
// compresses the distant billows into streaks just above the horizon.
float vapor(vec2 p) {
	vec2 flow = vec2(turbulence(p*.53),turbulence(p*.7+91.));
	return turbulence(p + flow*1.35) + .21*turbulence(p*3.7+flow*3.);
}
vec3 outside(vec2 st) {
	float aspect = size.x/size.y;
	vec2 d = (st-sun())*vec2(aspect,1.);
	float r = length(d);
	float h = st.y;
	vec2 p = vec2((st.x-.5)*aspect,1.) / (h+.08);
	p *= vec2(2.1,2.7);
	p += dawn ? vec2(31.7,19.2) : vec2(5.,2.7);
	float veil = vapor(p*.73);
	float cloud = vapor(p*1.68+23.);
	float high = turbulence(p*vec2(.81,2.65)+veil);
	float depth = texture(land,vec2(st.x,1.-h)).r;
	vec3 sky;
	vec3 hill;
	if (rain || snow) {
		float light = exp(-length((st-vec2(.64,.51))*vec2(1.9,2.5)));
		float fog = (snow?.435:.48)+veil*.72+cloud*.35+.105*high+light*.53-.49*(h-.5);
		sky = rain ? mix(vec3(.043,.145,.23), vec3(.79,.935,.98), fog)
		           : mix(vec3(.165,.25,.395), vec3(.9,.965,1.),fog);
		hill = rain ? vec3(.023,.083,.126) : vec3(.065,.145,.24);
	} else {
		vec3 zenith = dawn ? vec3(.175,.395,.625) : vec3(.085,.092,.265);
		vec3 mid = dawn ? vec3(.72,.665,.79) : vec3(.54,.29,.53);
		vec3 rose = dawn ? vec3(1.,.585,.52) : vec3(.995,.335,.365);
		vec3 fire = dawn ? vec3(1.,.68,.32) : vec3(1.,.46,.135);
		float above = h + .055*abs(d.x) + .022*high;
		sky = mix(fire,rose,smoothstep(.2,.43,above));
		sky = mix(sky,mid,smoothstep(.35,.63,above));
		sky = mix(sky,zenith,smoothstep(.47,1.04,above));
		float flare = exp(-r*3.9);
		sky += vec3(.33,.29,.105)*flare;
		sky += vec3(.16,.046,.018)*exp(-abs(d.y)*9.);
		// Lit cirrus above the more opaque deck.
		vec3 silk = mix(rose*1.28,vec3(1.,.6,.68), smoothstep(.55,.9,h));
		sky = mix(sky,silk,.52*smoothstep(.025,.35,high+.4*veil));
		float body = veil*.78 + cloud*.54 + high*.2 - (dawn?.037:.015);
		float a = smoothstep(-.072,.153,body)*smoothstep(.135,.29,h);
		float edge = smoothstep(-.10,.065,body)-smoothstep(.04,.27,body);
		float shadow = smoothstep(.01,.28,body+.09*high);
		vec3 core = mix(mid*.64,zenith*.66,smoothstep(.3,.96,h));
		vec3 lit = mix(vec3(1.,.32,.305), vec3(1.,.77,.41), flare);
		lit += vec3(.27,.13,.19)*float(dawn);
		vec3 cloudColor = mix(lit,core,shadow*.82+.13);
		cloudColor += (high*.19+cloud*.11)+.32*lit*edge;
		sky = mix(sky,cloudColor,a*(dawn?.75:.93));
		sky += vec3(1.,.5,.12)*pow(flare,2.)*.78;
		sky += vec3(1.,.84,.46)*exp(-r*23.)*.76;
		float disk = 1.-smoothstep(.026,.028,r);
		sky = mix(sky,vec3(1.3,1.24,1.01),disk);
		hill = dawn ? vec3(.067,.098,.212) : vec3(.047,.032,.108);
	}
	if(landscape && depth>.01) {
		float fog = ((rain || snow) ? .83 : .62)*(1.-depth);
		fog += .15*(1.-smoothstep(.125,.255,h)) + .12*high;
		if (snow) fog+=.026;
		vec3 haze = (rain||snow) ? sky : mix(vec3(.705,.35,.53),vec3(1.,.58,.29),exp(-abs(d.x)*4.));
		sky = mix(hill,haze,fog);
		if(dawn||dusk) sky += vec3(.66,.255,.085)*exp(-r*7.)*(1.-depth);
	}
	return sky;
}

void main() {
	color=vec4(outside(uv)+grain()*.006,1.);
}
`
