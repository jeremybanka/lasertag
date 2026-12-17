import { DAYPARTS, SKY_CONDITIONS } from "../sky.ts"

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
uniform ivec2 scene;
uniform float time;
uniform float scale;
uniform sampler2D randomMap;

#define clearSky (scene.x == ${SKY_CONDITIONS.indexOf("clear")})
#define broken (scene.x == ${SKY_CONDITIONS.indexOf("partly-cloudy")})
#define overcast (scene.x == ${SKY_CONDITIONS.indexOf("cloudy")})
#define rain (scene.x == ${SKY_CONDITIONS.indexOf("rain")})
#define snow (scene.x == ${SKY_CONDITIONS.indexOf("snow")})
#define dawn (scene.y == ${DAYPARTS.indexOf("dawn")})
#define day (scene.y == ${DAYPARTS.indexOf("day")})
#define dusk (scene.y == ${DAYPARTS.indexOf("dusk")})
#define night (scene.y == ${DAYPARTS.indexOf("night")})

float noise(vec2 p) {
	return textureLod(randomMap, (p + .5) / 256., 0.).r;
}
float grain() {
	return fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715)))) - .5;
}
// A strip cuts through the middle of a wider pane. Keep a single world
// unit for both axes, including the optics, ice and precipitation.
float paneHeight() { return max(size.y,size.x*.5); }
vec2 pane(vec2 pixel) {
	return vec2(pixel.x, pixel.y+(paneHeight()-size.y)*.5)/paneHeight();
}
// Scattered light on the wet or frozen pane.
vec3 skylight() {
	if (night) return vec3(.82,.752,.692);
	if (dusk) return vec3(1.,.68,.575);
	if (dawn) return vec3(1.,.89,.83);
	return vec3(.93,.975,1.);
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
float vapor(vec2 p, float age) {
	// Larger billows turn over more slowly than the wisps on their edges.
	vec2 flow = vec2(turbulence(p*.53+age*vec2(.008,.013)),
		turbulence(p*.7+91.+age*vec2(-.012,.014)));
	return turbulence(p + flow*1.35) + .21*turbulence(p*3.7+flow*3.+vec2(.047,-.039)*age);
}

// Look through low scud into a continuous, higher sheet of stratus.
// Project the underside of the lower deck onto a shallow plane so its
// distant folds flatten into streaks across the bottom of the window.
vec3 storm(vec2 st, float span, float warmth) {
	vec2 ray = vec2((st.x-.5)*span,1.);
	vec2 p = ray*vec2(2.8,7.9)/(.66+.59*st.y);
	p = (p-vec2(0.,8.28))/scale;
	p += dawn ? vec2(12.02,24.32) : dusk ? vec2(5.1,1.82) :
		night && overcast ? vec2(27.6,11.3) : vec2(15.34,4.5);
	float age = time*(rain ? 1.32 : 1.);
	float high = vapor((p-age*vec2(.038,.009))*vec2(.72,1.17)+41.,age*.57);
	p -= age*vec2(.105,-.018);
	vec2 curl = vec2(turbulence(p*.67+vec2(.013,.009)*age),
		turbulence(p*.79+17.3+vec2(-.008,.016)*age));
	vec2 q = p+curl*1.13;
	float base = turbulence(q);
	float ragged = turbulence(q*3.8+curl+8.+vec2(-.05,.066)*age);
	float density = base+.33*ragged+.19*high+.036;

	// Light skims the base from below the frame. Broad forms cast shadows
	// across the folds. A shorter sample picks out their bright edges.
	vec2 toward = dawn ? vec2(-.75,1.) : vec2(.78,1.);
	float nearCloud = turbulence(q+toward*.065);
	float farCloud = turbulence(q+toward*.27);
	float shadow = .65*nearCloud+.35*farCloud;
	float lip = clamp((base-nearCloud)*3.1+.32*ragged,-.35,.5);
	float transmit = 1.-smoothstep(-.19,.09,density);
	float light = exp(-max(0.,shadow+.11)*5.);

	if (day) {
		vec3 upper = mix(vec3(.42,.54,.62),vec3(.91,.94,.94),smoothstep(-.23,.29,high));
		vec3 lower = mix(vec3(.09,.16,.24),vec3(.47,.55,.62),light);
		lower += .074*lip+.075*ragged;
		return mix(mix(lower,upper,transmit),vec3(.69,.754,.795),.11+.23*(1.-st.y));
	}
	if (night && overcast) {
		// Dry cloud, low and close, with the city's light soaking up into it. Its
		// folds stay nearer each other than in rain, so it is calmer.
		vec3 upper = mix(vec3(.245,.222,.216),vec3(.4,.355,.34),smoothstep(-.25,.3,high));
		vec3 lower = mix(vec3(.112,.1,.098),vec3(.285,.252,.243),light);
		vec3 city = vec3(.5,.29,.245);
		float glow = .6*pow(1.-st.y,1.5);
		upper = mix(upper,city,clamp(glow*(.9+high),0.,1.));
		lower = mix(lower,city,clamp(glow*(.2+.5*light+.5*lip),0.,1.));
		lower += .045*lip+.04*ragged;
		return mix(lower,upper,.08+.84*transmit);
	}
	if (rain) {
		// The same deck in each hour's own colors. Rain lets less of the sun
		// through than a dry overcast, so it warms only the lowest folds.
		vec3 dark = night ? vec3(.092,.081,.08) : dawn ? vec3(.33,.385,.55) : vec3(.12,.1,.235);
		vec3 pale = night ? vec3(.272,.243,.233) : dawn ? vec3(.655,.69,.84) : vec3(.365,.285,.5);
		vec3 open = night ? vec3(.43,.378,.36) : dawn ? vec3(.89,.855,.945) : vec3(.565,.43,.66);
		vec3 low = night ? vec3(.52,.31,.262) : dawn ? vec3(.995,.83,.855) : vec3(.9,.47,.545);
		// After dark the city lights the whole base from below.
		float glow = night ? .62*pow(1.-st.y,1.6) : warmth;
		vec3 upper = mix(pale,open,smoothstep(-.23,.29,high));
		upper = mix(upper,low,clamp(glow*(.85+high),0.,1.));
		vec3 lower = mix(dark,pale,light);
		lower = mix(lower,low,clamp(glow*(.1+.5*light+.5*lip),0.,1.));
		lower += (.074*lip+.075*ragged)*(night ? .55 : 1.);
		return mix(lower,upper,.04+.92*transmit);
	}
	vec3 deep = dawn ? vec3(.227,.296,.415) : vec3(.087,.094,.173);
	vec3 grey = dawn ? vec3(.59,.643,.731) : vec3(.34,.305,.411);
	vec3 ember = dawn ? vec3(1.,.76,.55) : vec3(1.,.48,.20);
	vec3 rose = dawn ? vec3(.983,.656,.636) : vec3(.96,.344,.329);
	vec3 upper = mix(grey,rose,.44+.67*high);
	upper = mix(upper,ember,clamp(warmth*(1.1+high*1.4),0.,1.));
	upper += .15*high;
	vec3 lower = mix(deep,grey,.14+.61*light+.32*high);
	float bounce = warmth*(.12+.64*light+.57*lip);
	lower = mix(lower,rose,clamp(bounce,0.,1.))+.103*lip+.085*ragged;
	return mix(lower,upper,.055+.93*transmit);
}

// Each daypart supplies both open sky and the light on the cloud deck.
// Store the unobstructed fraction in alpha so stars stay behind the clouds.
vec4 outside(vec2 st) {
	float span = size.x/paneHeight();
	float h = .48+.52*st.y;
	// A broad wash from an offscreen sun. Both the vertical and lateral
	// gradients continue past the edge of the skylight.
	float across = dawn ? st.x : 1.-st.x;
	float warmth = exp(-1.66*st.y-.63*across);
	if (rain || (overcast && !day)) {
		return vec4(storm(st,span,warmth)+grain()*.006,0.);
	}
	vec2 p = vec2((st.x-.5)*span*.76,1.) / (h+.08);
	p *= vec2(2.1,2.7);
	p=vec2(p.x,p.y-3.4)/scale+vec2(0.,3.4);
	p += dawn ? vec2(31.7,19.2) : day && broken ? vec2(26.,6.) : vec2(5.,2.7);
	// Shear between levels exposes and obscures the high sheet. Recompute
	// coverage and lighting from the evolving density at each sample.
	float age = time*(clearSky ? (night ? 0. : .55) : 1.);
	float veil = vapor((p-vec2(.042,.007)*age)*.73,age*.55);
	float cloud = vapor((p-vec2(.081,-.013)*age)*1.68+23.,age);
	float high = turbulence((p-vec2(.027,.002)*age)*vec2(.81,2.65)+veil);
	float density = veil*.78 + cloud*.54 + high*.2;
	float body = density - (dawn ? .037 : .015);
	float cover = clearSky ? 0. : broken ? smoothstep(-.072,.153,body) : 1.;
	float shadow = smoothstep(.01,.28,body+.09*high);
	float cloudiness = veil*.72+cloud*.35+.105*high;
	float light = exp(-length((st-vec2(.64,.51))*vec2(1.9,2.5)));
	vec3 sky;
	if (night) {
		// Coal and amber after dark. Light from below diffuses through the
		// cloud base and scatters most strongly in snow.
		float glow = pow(1.-st.y,2.)*(.46+.32*light+.23*veil);
		float band = st.x*.72+st.y*.68-.74 + .13*high+.052*veil;
		float dust = exp(-band*band*46.)*max(0.,.38+high*1.9+cloud*1.36);
		vec3 stars = vec3(.039,.036,.036)+vec3(.208,.168,.151)*dust
			+vec3(.24,.117,.104)*glow;
		// Breaks in the cloud base take a little of the city's reflected light.
		float mist = smoothstep(-.32,.31,cloudiness);
		vec3 deck = vec3(.077,.073,.073)
			+vec3(.219,.21,.206)*mist*(.46+light)
			+vec3(.342,.174,.154)*(glow+.24*light);
		if (snow) deck+=vec3(.065,.061,.061);
		sky=mix(stars,deck,cover);
	} else if (day) {
		if (snow) {
			float fog=.38+cloudiness+light*.38-.23*(st.y-.5);
			sky=mix(vec3(.165,.25,.395),vec3(.86,.945,1.),fog);
		} else if (overcast) {
			float fog=.39+.61*light-.25*(st.y-.5)+cloudiness*1.1;
			sky=mix(vec3(.177,.259,.364),vec3(.93,.951,.974),fog);
		} else {
			float air=pow(1.-st.y,.84);
			sky=mix(vec3(.053,.349,.71),vec3(.606,.855,.977),air);
			sky+=vec3(.27,.196,.118)*exp(-length(st-vec2(.85,1.19))*2.);
			sky+=.09*smoothstep(.05,.33,high+.3*veil);
			vec3 cumulus=mix(vec3(1.,1.,.98),vec3(.54,.667,.805),shadow*.85);
			cumulus+=.22*high+.13*cloud;
			sky=mix(sky,cumulus,cover);
		}
	} else {
		vec3 zenith = dawn ? vec3(.175,.395,.625) : vec3(.085,.092,.265);
		vec3 mid = dawn ? vec3(.72,.665,.79) : vec3(.54,.29,.53);
		vec3 rose = dawn ? vec3(1.,.61,.625) : vec3(.995,.327,.39);
		vec3 fire = dawn ? vec3(1.,.745,.415) : vec3(1.,.53,.195);
		float above = .31+.714*st.y + .045*across + .028*high;
		sky = mix(fire,rose,smoothstep(.2,.43,above));
		sky = mix(sky,mid,smoothstep(.35,.63,above));
		sky = mix(sky,zenith,smoothstep(.47,1.04,above));
		float flare = .33*warmth;
		sky += vec3(.35,.34,.19)*flare;

		vec3 silk = mix(rose*1.28,vec3(1.,.6,.68), smoothstep(.55,.9,h));
		sky = mix(sky,silk,(clearSky ? .18 : .52)*smoothstep(.025,.35,high+.4*veil));
		if (broken) {
			float edge = smoothstep(-.10,.065,body)-smoothstep(.04,.27,body);
			vec3 core = mix(mid*.64,zenith*.66,smoothstep(.3,.96,h));
			vec3 lit = mix(vec3(1.,.32,.305), vec3(1.,.77,.41), flare);
			lit += vec3(.27,.13,.19)*float(dawn);
			vec3 cloudColor = mix(lit,core,shadow*.82+.13);
			cloudColor += (high*.19+cloud*.11)+.32*lit*edge;
			sky = mix(sky,cloudColor,cover*(dawn ? .75 : .93));
		} else if (!clearSky) {
			vec3 base = dawn ? vec3(.41,.49,.63) : vec3(.135,.13,.28);
			float thickness = smoothstep(-.24,.3,density);
			vec3 deck = base + vec3(.34,.285,.27)*(1.-thickness)
				+vec3(.47,.205,.128)*flare+.10*high;
			sky=mix(sky,deck,.45+.21*thickness);
			if (snow) sky=mix(sky,vec3(.84,.848,.953),dawn ? .34 : .16);
		}
	}
	return vec4(sky+grain()*.006,1.-cover);
}

void main() {
	color=outside(uv);
}
`
