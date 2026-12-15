import { common } from "./sky.ts"

export const windowView =
	common +
	`
in vec2 uv;
uniform sampler2D sky;
uniform sampler2D frost;

vec3 lake(vec2 p) {
	float y=.128-p.y;
	vec2 q=vec2(p.x*size.x/size.y*56.,y*960.);
	float wave=noise(q+vec2(time*.5,time*1.4))-.5;
	wave+=.64*(noise(q*vec2(.52,.35)-time*.37)-.5);
	wave+=.37*(noise(q*vec2(.16,.12)+time*.12)-.5);
	float z=sqrt(max(0.,y)*8.);
	vec2 reflected=vec2(p.x+wave*z*.016,.128+y*(1.45+wave*1.28));
	vec3 c=textureLod(sky,reflected,1.+z).rgb;
	float dx=abs((p.x-sun().x)*size.x/size.y+.079*wave*z);
	float spec=exp(-dx*(60.-25.*z))*smoothstep(.08,.63,wave+.22);
	c=mix(c,vec3(.12,.15,.245),.2+z*.28);
	c+=vec3(.95,.57,.25)*spec;
	return c+wave*.042;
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
vec3 lights(vec2 p){
	vec3 sum=vec3(0.);
	for(int i=0;i<3;i++) {
		float layer=float(i);
		vec2 q=p*vec2(10.+layer*7.,12.);
		float key=floor(q.x)+layer*67.;
		float h=noise(vec2(key,31.));
		vec2 d=vec2(fract(q.x)-.5+(h-.5)*.43,q.y-1.71-.75*noise(vec2(key,7.)));
		d.x*=12./(10.+layer*7.);
		float r=length(d)/(.058+.13*h);
		float lens=1.-smoothstep(.73,1.15,r);
		vec3 tone=mix(vec3(.28,.66,.88),vec3(1.,.56,.20),step(.32,noise(vec2(key,4.))));
		sum+=tone*(.44*lens+.25*exp(-r*r*.3))*h*h;
	}
	return sum;
}
void main() {
	vec2 p=gl_FragCoord.xy/size.y;
	vec2 st=wind(uv);
	vec3 c=textureLod(sky,st,rain?4.6:snow?1.2:0.).rgb;
	if(rain) {
		if(landscape) c+=lights(p);
		c+=.036*streaks(p);
	} else if(snow) {
		float f=texture(frost,vec2(uv.x,1.-uv.y)).r;
		vec2 margin=min(uv,1.-uv)*vec2(size.x/size.y,1.);
		float cold=min(margin.x,margin.y)+.35*min(max(margin.x,margin.y),.23);
		float pattern=noise(p*24.)*.075+noise(p*73.)*.04+noise(p*218.)*.016;
		float mist=1.-smoothstep(.012,.156,cold+.04-pattern);
		float crystals=noise(p*674.);
		float edge=f*(.38+.52*crystals);
		c=mix(c,textureLod(sky,uv+(crystals-.5)*.046,4.).rgb,mist*.8);
		c=mix(c,vec3(.84,.92,1.),mist*(.36+.41*crystals));
		c+=edge*.41+mist*pow(crystals,5.)*.23;
	} else if(landscape && uv.y<.128) {
		c=lake(uv);
	}
	float shade=.34*dot(uv-.5,uv-.5);
	if(dawn||dusk) shade*=smoothstep(.03,.14,length((uv-sun())*vec2(size.x/size.y,1.)));
	c*=1.-shade;
	color=vec4(c+grain()*.016,1.);
}
`

// Sprites use CSS-independent radii, expressed as fractions of the height.
export const points = `#version 300 es
layout(location=0) in vec4 particle;
uniform vec2 size;
out float seed;
out float radius;
void main(){
	radius = particle.z*size.y;
	seed=particle.w;
	gl_PointSize=ceil(2.65*radius);
	gl_Position=vec4(particle.xy*vec2(size.y/size.x,1.)*2.-1.,0.,1.);
}
`

export const rainGlass =
	common +
	`
in float seed;
in float radius;
uniform sampler2D sky;
void main() {
	vec2 p=(gl_PointCoord-.5)*ceil(2.65*radius)/radius;
	p.y=-p.y;
	float k=seed*73.;
	p.x*=1.+.16*sin(k)+.15*p.y;
	p.x+=.08*sin(4.*p.y+k)*p.y;
	p.y*=.95+.106*cos(k*7.);
	float r=length(p);
	float a=atan(p.y,p.x);
	r+=r*r*(.042*sin(3.*a+k)+.025*sin(5.*a-k));
	float aa=.62/radius;
	if (r>1.23+aa) discard;
	// A spherical cap inverts the horizon. Grazing rays catch a narrow
	// reflection from above, while the lower lip concentrates skylight.
	float z=sqrt(max(.0,1.-r*r));
	vec2 at=gl_FragCoord.xy/size;
	vec2 ray=vec2(.51,.244)+vec2(.46,.24)*(at-.5)-p*(.36+.22*seed+.46*(1.-z));
	vec3 lens=textureLod(sky,wind(clamp(ray,0.,1.)),1.25).rgb;
	float horizon=smoothstep(-.12,.14,ray.y);
	lens*=.29+.60*horizon;
	lens=mix(lens,textureLod(sky,at,3.).rgb,.25);
	float rim=smoothstep(.71,1.,r);
	lens*=1.-rim*.76;
	float caustic=exp(-pow(abs(r-.754)*6.,2.))*smoothstep(.25,.85,-p.y+.27*p.x);
	lens+=vec3(.44,.59,.72)*caustic;
	float spec=length((p-vec2(-.28,.703))*vec2(.79,1.5));
	float glint=exp(-spec*spec*69.)+exp(-spec*spec*12.)*.32;
	glint+=.43*exp(-pow(abs(r-.898)*20.,2.))*smoothstep(.44,.84,p.y-.32*p.x);
	lens+=glint*vec3(1.04,1.15,1.21);
	float cover=1.-smoothstep(.97-aa,.99+aa,r);
	float shade=(1.-smoothstep(.89,1.25+aa,length(p+vec2(-.025,.08))))*.48;
	color=vec4(mix(vec3(.013,.06,.095),lens,cover),max(cover,shade)*(.71+.29*smoothstep(1.,5.,radius)));
}
`

export const flurry = `#version 300 es
precision highp float;
in float seed;
in float radius;
out vec4 color;
uniform float time;
void main(){
	vec2 p=(gl_PointCoord-.5)*ceil(2.65*radius)/radius;
	float roll=seed*123.+time*(seed-.5)*4.;
	p=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*p;
	float blur=smoothstep(3.,10.,radius);
	p.x*=1.+(.5+.42*sin(roll*1.4))*(1.-blur);
	float r=length(p);
	r+=.115*sin(atan(p.y,p.x)*5.+roll)*(1.-blur);
	float a=1.-smoothstep(.42-.41*blur,1.17,r);
	color=vec4(.93,.975,1.,a*(.54+seed*.46)*(1.-.6*blur));
}
`
