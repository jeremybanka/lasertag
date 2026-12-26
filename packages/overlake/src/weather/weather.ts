import { common } from "./sky.ts"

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
	return clamp(log2(float(textureSize(sky,0).y)*.009),1.,4.);
}
`

export const windowView =
	common +
	focus +
	`
in vec2 uv;
// A picture of the sky, to be kept. Nothing in it is caught as it falls.
uniform bool calm;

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
	if(rain && !calm) c+=(day ? .034 : .011)*streaks(p)+grain()*.013;
	color=vec4(calm ? c : c+grain()*.014,1.);
}
`

/**
 * What is on the glass is drawn as light and shade alone, premultiplied, with
 * none of the sky in it. So it belongs to the pane, and any part of any sky
 * can be behind it.
 */
const layers = `
vec4 over(vec4 below, vec3 tint, float amount) {
	amount=clamp(amount,0.,1.);
	return vec4(tint,1.)*amount+below*(1.-amount);
}
// The color of this sky as a whole.
vec3 ambient() { return textureLod(nextSky,vec2(.5),20.).rgb; }
// Where no light comes through a drop. By day it is a deep tone of the sky and
// not black, so that it is still that sky's when it is held lighter for ink.
vec3 shaded() {
	vec3 deep=ambient()*.25;
	return night ? vec3(.012,.009,.007) :
		max(vec3(0.),mix(vec3(dot(deep,vec3(.2126,.7152,.0722))),deep,1.9));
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
	diameter=ceil(radius*(motion.x<0. ? 3.+length(motion.yz) :
		2.65+3.8*motion.x+2.6*min(1.,length(motion.yz))));
	gl_PointSize=diameter;
	// Bias a short crop toward the larger beads in the upper half.
	float anchor=.5+.22*smoothstep(1.25,3.,zoom);
	float y=((particle.y-anchor)*zoom+anchor-.5)*height/size.y+.5;
	gl_Position=vec4(vec2(particle.x*zoom*height/size.x,y)*2.-1.,0.,1.);
}
`

export const waterSurface =
	common +
	`
in float seed;
in float radius;
in vec4 flow;
in float diameter;

// Red and green describe rounded lenses. Blue is the shallow film.
// Keep them separate so a new bead can rise through a draining streak.
void main() {
	// Face the flat contact patch through the glass. Light enters the
	// curved water surface on the far side and leaves through the pane.
	vec2 p=(gl_PointCoord-.5)*diameter/radius;
	p.y=-p.y;
	// Store all water in one relief map. MAX blending gives a single
	// continuous contact patch at a fork, without internal rims.
	if(flow.x<0.) {
		vec2 axis=flow.yz;
		float l2=max(dot(axis,axis),.0001);
		float along=.5+dot(p,axis)/l2;
		float lateral=length(p-(along-.5)*axis);
		// Project onto the tapered envelope, including its round end caps.
		float dw=flow.w-seed;
		float t=clamp(along+lateral*dw/sqrt(l2*max(.0001,l2-dw*dw)),0.,1.);
		float w=max(.01,mix(seed,flow.w,t));
		float r=length(p-(t-.5)*axis)/w;
		// The far end of each segment was wetted one step later.
		float age=max(0.,-1.-flow.x-t);
		float sheet=(1.-smoothstep(.7,1.08,r))*(1.-.4*r*r);
		color=vec4(0.,0.,max(0.,sheet)*exp(-.045*age-.001*age*age),0.);
		return;
	}
	float k=seed*73.;
	// Pull the upper meniscus into the attached channel, keeping the
	// leading cap almost round. The receding edge thins with speed.
	float run=smoothstep(.02,.47,flow.x);
	float rear=smoothstep(.03,1.04,p.y);
	p.x+=run*.066*p.y*sin(k+1.4*p.y);
	p.x*=1.+run*(.13+.25*rear);
	p.y/=1.+run*.1;
	// Two spherical caps share a meniscus at contact. As the secondary
	// lobe drains, both caps run into the middle of the new drop.
	if(flow.w>.035) {
		float ra=pow(max(.01,1.-flow.w*flow.w*flow.w),1./3.);
		// Their shares of the middle are those of the glass they cover.
		float share=flow.w*flow.w/(ra*ra+flow.w*flow.w);
		vec2 a=p+flow.yz*share;
		vec2 b=a-flow.yz;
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
	float width=min(1.,radius/22.);
	float h=clamp(.27+.68*(1.-r)*(.38+.62*width),0.,1.);
	color=vec4(h,h*width,0.,h*seed);
}
`

export const rainGlass =
	common +
	focus +
	layers +
	`
uniform sampler2D water;
in vec2 uv;
// How much of its dark rim and bright points a drop keeps. All of them cut a
// hard line in front of a soft sky.
const float RIM=.45, SHINE=.5;
vec4 lit(vec4 below, float amount) {
	return amount>0. ? over(below,skylight(),amount*1.6) : over(below,shaded(),-amount*1.9);
}
void main() {
	vec4 sampleWater=texture(water,uv);
	if(max(sampleWater.r,sampleWater.b)<.012) discard;
	vec2 stepSize=1./size;
	float wet=sampleWater.b;
	vec4 film=vec4(0.);
	if(wet>.01){
		// A shallow streak mostly transmits the sky. Its banks bend light
		// sideways without the closed dark reflection of a round drop.
		vec2 dx=vec2(stepSize.x*2.,0.);
		vec2 dy=vec2(0.,stepSize.y*2.);
		float across=texture(water,uv-dx).b-texture(water,uv+dx).b;
		float along=texture(water,uv-dy).b-texture(water,uv+dy).b;
		vec2 tilt=vec2(across,.35*along)*paneHeight()*.0036;
		tilt/=1.+length(tilt);
		film=lit(film,(.015-.115*tilt.x-.06*dot(tilt,tilt))*smoothstep(0.,.31,wet)*(.4+.43*wet));
	}
	if(sampleWater.r<.012) {
		color=film;
		return;
	}
	float left=texture(water,uv-vec2(stepSize.x,0.)).r;
	float right=texture(water,uv+vec2(stepSize.x,0.)).r;
	float bottom=texture(water,uv-vec2(0.,stepSize.y)).r;
	float top=texture(water,uv+vec2(0.,stepSize.y)).r;
	float height=sampleWater.r;
	vec2 slope=vec2(left-right,bottom-top);
	vec2 n=slope/max(.001,length(slope));
	float radius=max(.72,22.*sampleWater.g/sampleWater.r);
	float k=6.283*sampleWater.a/sampleWater.r;
	float r=clamp(1.-(height-.27)/(.68*(.38+.62*radius/22.)),0.,2.);
	float aa=.57/radius;
	vec2 p=n*r;
	float a=atan(n.y,n.x+.00001);
	float stream=smoothstep(.08,.74,wet)*smoothstep(.04,.77,p.y);
	// A drop is a lens, and shows the sky upside down: darker toward its top,
	// where the zenith would be, and lighter toward its foot.
	vec4 lens=lit(vec4(0.),stream*(.011-.039*p.x)-.045*max(0.,p.y));
	lens=lit(lens,.037*smoothstep(.1,.93,-p.y));
	float up=dot(n,normalize(vec2(-.13+.15*sin(k),1.)));
	// The dark sky reflection widens along the upper meniscus. The
	// center transmits the sky almost unchanged. No viewer-side shadow.
	float width=.139+.075*up+.025*cos(a*3.+k)+.023*sin(k);
	float edge=smoothstep(1.-width-aa,1.-width*.65+aa,r);
	lens=over(lens,shaded(),(night ? 1. : 1.2)*RIM*edge*(.73+.165*up)*(1.-stream));
	// Backlight converges to a point on the lower lip of the drop.
	float angle=a+1.37+.26*sin(k);
	vec2 light=vec2(2.*sin(.5*angle),r-.925);
	float spot=exp(-dot(light,light)*133.);
	float glint=exp(-dot(light,light)*34.);
	float base=smoothstep(.24,.93,-p.y);
	float shine=base*.056+SHINE*(.26*glint+1.29*spot);
	// A broken reflection of the bright sky follows the far rim.
	vec2 fleck=vec2(a-.84-.32*cos(k),r-.919);
	shine+=SHINE*(1.-.8*stream)*.84*exp(-dot(fleck,fleck)*208.);
	fleck.x+=.21;
	shine+=SHINE*(1.-.8*stream)*.48*exp(-dot(fleck,fleck)*430.);
	lens=over(lens,skylight(),shine);
	float cover=(1.-smoothstep(1.-aa,1.+aa,r))*(.61+.39*smoothstep(1.,5.,radius));
	cover*=1.-stream*.94;
	// The last pass puts all of this out of focus.
	color=lens*cover+film*(1.-lens.a*cover);
}
`
export const flurry =
	common +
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
	color=vec4(skylight(),a*(.54+seed*.46)*(1.-.6*blur));
}
`
