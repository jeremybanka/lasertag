import { common } from "./sky.ts"

// A thin, uneven film across the pane. Its coordinates stay fixed when
// the clouds move. A small crop should see the same texture as a wide one.
const frost = `
float ice(vec2 p) {
	vec2 drift = vec2(noise(p*10.), noise(p*8.+17.));
	vec2 q = p + drift*.025;
	float film = .48*noise(q*7.)+.32*noise(q*21.)+.2*noise(q*62.);
	return smoothstep(.29,.82,film);
}
`

const focus = `
// Keep the rain in focus while retaining the large cloud shadows
// behind it. The blur scales with the window, including narrow slices.
float rainBlur() {
	return day ? clamp(log2(size.y*.009),1.,4.) : 5.1;
}
`

export const windowView =
	common +
	focus +
	frost +
	`
in vec2 uv;
uniform sampler2D sky;

// Star positions stay fixed while the cloud transmittance moves above them.
float stars(vec2 pixel) {
	float sum=0.;
	for(int i=0;i<3;i++){
		float layer=float(i);
		float spacing=(18.+layer*23.)*scale;
		vec2 pos=pixel/spacing+layer*37.;
		vec2 cell=floor(pos);
		float key=noise(cell);
		vec2 center=vec2(noise(cell+13.),noise(cell+91.))*.78+.11;
		vec2 delta=(fract(pos)-center)*spacing;
		float d=length(delta);
		float sparkle=.82+.18*sin(time*(.68+key)+center.x*53.);
		float radius=(.48+.21*layer)*scale;
		float strength=smoothstep(.49,.97,key);
		sum+=strength*sparkle*(exp(-d*d/(radius*radius))+.16*exp(-d/(radius*2.)));
	}
	return sum;
}

float streaks(vec2 p) {
	float value=0.;
	for(int i=0;i<3;i++){
		float layer=float(i);
		vec2 q=vec2(p.x+p.y*(.148+layer*.024),p.y)*vec2(91.-layer*24.,5.-layer);
		float n=noise(vec2(floor(q.x),layer*43.));
		q.y+=time*(3.+3.*n)+n*25.;
		float x=fract(q.x)-.17-.66*noise(floor(q));
		float y=fract(q.y)-.5;
		value+=exp(-x*x*70.-y*y*28.)*n;
	}
	return value;
}
void main() {
	vec2 p=gl_FragCoord.xy/size.y;
	vec2 st=wind(uv);
	vec4 view=textureLod(sky,st,rain ? rainBlur() : snow ? 1.5 : 0.);
	vec3 c=view.rgb;
	if (night && (clearSky || broken)) {
		c+=vec3(1.,.906,.817)*stars(gl_FragCoord.xy)*view.a;
	}
	if(rain) {
		c+=(day ? .034 : .011)*streaks(p)+grain()*.013;
	} else if(snow) {
		float film=ice(p);
		// Short striations in three directions catch the light like rime.
		vec2 q=p*size.y+vec2(noise(p*97.),noise(p*86.))*4.;
		float frost=0.;
		for(int i=0;i<3;i++){
			q=mat2(.5,.866,-.866,.5)*q;
			frost+=pow(noise(q*vec2(.12,.83)),4.);
		}
		vec2 scatter=vec2(noise(p*431.),noise(p*537.))-.5;
		c=mix(c,textureLod(sky,st+scatter*.035,4.5).rgb,film*.78);
		c=mix(c,skylight(),film*(night ? .09 : .14));
		c+=skylight()*film*(.065*frost+grain()*.058);
	}
	color=vec4(c+grain()*.014,1.);
}
`
// A single magnification for both axes preserves the lens curvature.
export const points = `#version 300 es
layout(location=0) in vec4 particle;
uniform vec2 size;
uniform float zoom;
out float seed;
out float radius;
void main(){
	radius = particle.z*size.y*zoom;
	seed=particle.w;
	gl_PointSize=ceil(2.65*radius);
	// Bias a short crop toward the larger beads in the upper half.
	float anchor=.5+.22*smoothstep(1.25,3.,zoom);
	float y=(particle.y-anchor)*zoom+anchor;
	gl_Position=vec4(vec2(particle.x*zoom*size.y/size.x,y)*2.-1.,0.,1.);
}
`

export const rainGlass =
	common +
	focus +
	`
in float seed;
in float radius;
uniform sampler2D sky;
void main() {
	// Face the flat contact patch through the glass. Light enters the
	// curved water surface on the far side and leaves through the pane.
	vec2 p=(gl_PointCoord-.5)*ceil(2.65*radius)/radius;
	p.y=-p.y;
	float k=seed*73.;
	p.x*=1.+.125*sin(k)+.055*p.y;
	p.x+=.08*sin(4.*p.y+k)*p.y;
	p.y*=.98+.11*cos(k*7.);
	float a=atan(p.y,p.x+.00001);
	float r=length(p);
	r+=r*r*(.044*sin(3.*a+k)+.022*sin(5.*a-k)+.014*sin(8.*a+k));
	float aa=.57/radius;
	if(r>1.+aa) discard;
	vec2 uv=gl_FragCoord.xy/size;
	vec2 n=p/max(length(p),.001);
	float z=sqrt(max(.0,1.-r*r));
	vec2 bend=p*(.092+.21*(1.-z))*vec2(size.y/size.x,1.);
	vec3 through=textureLod(sky,wind(clamp(uv-bend,0.,1.)),rainBlur()*.625).rgb;
	vec3 behind=textureLod(sky,wind(uv),rainBlur()).rgb;
	vec3 lens=mix(behind,through,.46);
	float up=dot(n,normalize(vec2(-.13+.15*sin(k),1.)));
	// The dark sky reflection widens along the upper meniscus. The
	// center transmits the sky almost unchanged. No viewer-side shadow.
	float width=.139+.075*up+.025*cos(a*3.+k)+.023*sin(k);
	float edge=smoothstep(1.-width-aa,1.-width*.65+aa,r);
	lens*=1.-.071*max(0.,p.y);
	lens+=.037*smoothstep(.1,.93,-p.y);
	lens=mix(lens,night ? vec3(.012,.009,.007) : behind*.085,edge*(.73+.165*up));
	// Backlight converges to a point on the lower lip of the drop.
	float angle=a+1.37+.26*sin(k);
	vec2 light=vec2(2.*sin(.5*angle),r-.925);
	float spot=exp(-dot(light,light)*133.);
	float glint=exp(-dot(light,light)*34.);
	float base=smoothstep(.24,.93,-p.y);
	lens+=skylight()*(base*.056+.26*glint+1.29*spot);
	// A broken reflection of the bright sky follows the far rim.
	vec2 fleck=vec2(a-.84-.32*cos(k),r-.919);
	lens+=skylight()*.84*exp(-dot(fleck,fleck)*208.);
	fleck.x+=.21;
	lens+=skylight()*.48*exp(-dot(fleck,fleck)*430.);
	float cover=1.-smoothstep(1.-aa,1.+aa,r);
	color=vec4(lens+grain()*.014,cover*(.61+.39*smoothstep(1.,5.,radius)));
}
`
export const flurry =
	common +
	frost +
	`
in float seed;
in float radius;
void main(){
	vec2 p=(gl_PointCoord-.5)*ceil(2.65*radius)/radius;
	float roll=seed*123.+time*(seed-.5)*4.;
	p=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*p;
	float blur=smoothstep(3.,10.,radius);
	p.x*=1.+(.5+.42*sin(roll*1.4))*(1.-blur);
	float r=length(p);
	r+=.115*sin(atan(p.y,p.x+.00001)*5.+roll)*(1.-blur);
	float a=1.-smoothstep(.42-.41*blur,1.17,r);
	a*=1.-.38*ice(gl_FragCoord.xy/size.y);
	color=vec4(skylight(),a*(.54+seed*.46)*(1.-.6*blur));
}
`
