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
uniform sampler2D sky;
uniform sampler2D nextSky;
uniform float blendTime;

vec4 atmosphere(vec2 st, float lod) {
	return mix(textureLod(sky,st,lod), textureLod(nextSky,st,lod),blendTime);
}

// Keep the rain in focus while retaining the large cloud shadows
// behind it. The blur scales with the window, including narrow slices.
float rainBlur() {
	return day ? clamp(log2(float(textureSize(sky,0).y)*.009),1.,4.) : 5.1;
}
`

export const windowView =
	common +
	focus +
	frost +
	`
in vec2 uv;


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
	vec2 p=pane(gl_FragCoord.xy);
	vec2 st=p*vec2(paneHeight()/size.x,1.);
	vec4 view=atmosphere(st,rain ? rainBlur() : snow ? 1.5 : 0.);
	vec3 c=view.rgb;
	if (night && (clearSky || broken)) {
		c+=vec3(1.,.906,.817)*stars(p*paneHeight())*view.a;
	}
	if(rain) {
		c+=(day ? .034 : .011)*streaks(p)+grain()*.013;
	} else if(snow) {
		float film=ice(p);
		// Short striations in three directions catch the light like rime.
		vec2 q=p*paneHeight()+vec2(noise(p*97.),noise(p*86.))*4.;
		float frost=0.;
		for(int i=0;i<3;i++){
			q=mat2(.5,.866,-.866,.5)*q;
			frost+=pow(noise(q*vec2(.12,.83)),4.);
		}
		vec2 scatter=vec2(noise(p*431.),noise(p*537.))-.5;
		c=mix(c,atmosphere(st+scatter*.035*vec2(paneHeight()/size.x,1.),4.5).rgb,film*.78);
		c=mix(c,skylight(),film*(night ? .09 : .14));
		c+=skylight()*film*(.065*frost+grain()*.058);
	}
	color=vec4(c+grain()*.014,1.);
}
`
// A single magnification for both axes preserves the lens curvature.
export const points = `#version 300 es
layout(location=0) in vec4 particle;
layout(location=1) in vec4 motion;
out vec4 flow;
out float diameter;
uniform vec2 size;
uniform float zoom;
out float seed;
out float radius;
void main(){
	float height=max(size.y,size.x*.5);
	radius = particle.z*height*zoom;
	seed=particle.w;
	flow=motion;
	// Attribute 1 is disabled for flakes, whose shader uses the original footprint.
	diameter=ceil(radius*(motion.x<0. ? 2.4+motion.z :
		2.65+3.8*motion.x+2.6*min(1.,length(motion.yz))));
	gl_PointSize=diameter;
	// Bias a short crop toward the larger beads in the upper half.
	float anchor=.5+.22*smoothstep(1.25,3.,zoom);
	float y=((particle.y-anchor)*zoom+anchor-.5)*height/size.y+.5;
	gl_Position=vec4(vec2(particle.x*zoom*height/size.x,y)*2.-1.,0.,1.);
}
`

export const rainGlass =
	common +
	focus +
	`
in float seed;
in float radius;
in vec4 flow;
in float diameter;

void main() {
	// Face the flat contact patch through the glass. Light enters the
	// curved water surface on the far side and leaves through the pane.
	vec2 p=(gl_PointCoord-.5)*diameter/radius;
	p.y=-p.y;
	vec2 uv=pane(gl_FragCoord.xy)*vec2(paneHeight()/size.x,1.);
	if(flow.x<0.) {
		// A shallow, short-lived rivulet bends light across the track.
		float x=p.x+p.y*flow.y;
		float fade=1.-smoothstep(0.,1.,abs(x));
		float weight=1.-smoothstep(-.5,.5,(abs(p.y)-flow.z*.5)/max(.2,flow.z));
		vec3 wet=atmosphere(uv-vec2(x*.068*paneHeight()/size.x,0.),rainBlur()*.58).rgb;
		color=vec4(wet+.086-.26*x,fade*weight*flow.w*.68);
		return;
	}
	float k=seed*73.;
	// The pinned rear contact stretches into a fine neck as the nose runs.
	float run=flow.x*(.84+.16*sin(k+time*7.));
	p.x+=run*.11*p.y*sin(k+1.4*p.y);
	float rear=max(p.y,0.)/(.8+max(p.y,0.));
	p.x*=1.+run*(.13+1.28*rear);
	p.y/=1.+run*(.22+1.59*rear);
	// Two spherical caps share a meniscus at contact. As the secondary
	// lobe drains, the combined volume settles around the center of mass.
	if(flow.w>.035) {
		float share=flow.w*flow.w*flow.w;
		vec2 a=p+flow.yz*share;
		vec2 b=a-flow.yz;
		float ra=pow(max(.01,1.-share),1./3.);
		float da=length(a)-ra, db=length(b)-flow.w;
		float neck=.47*flow.w;
		float h=clamp(.5+.5*(db-da)/neck,0.,1.);
		float surface=mix(db,da,h)-neck*h*(1.-h);
		vec2 normal=mix(b/max(.001,length(b)),a/max(.001,length(a)),h);
		p=normal/max(.001,length(normal))*max(0.,1.+surface/mix(flow.w,ra,h));
	}
	p.x*=1.+.125*sin(k)+.055*p.y;
	p.x+=.08*sin(4.*p.y+k)*p.y;
	p.y*=.98+.11*cos(k*7.);
	float a=atan(p.y,p.x+.00001);
	float r=length(p);
	r+=r*r*(.044*sin(3.*a+k)+.022*sin(5.*a-k)+.014*sin(8.*a+k));
	float aa=.57/radius;
	if(r>1.+aa) discard;
	vec2 n=p/max(length(p),.001);
	float z=sqrt(max(.0,1.-r*r));
	vec2 bend=p*(.092+.21*(1.-z))*vec2(paneHeight()/size.x,1.);
	vec3 through=atmosphere(uv-bend,rainBlur()*.625).rgb;
	vec3 behind=atmosphere(uv,rainBlur()).rgb;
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
	a*=1.-.38*ice(pane(gl_FragCoord.xy));
	color=vec4(skylight(),a*(.54+seed*.46)*(1.-.6*blur));
}
`
