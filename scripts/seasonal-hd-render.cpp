// V1.50.10 offline renderer. Same 12/16-second timelines as approved previews.
// Coordinates follow the original design space. Rasterize every effect at output
// resolution, without stretching low-resolution animation frames.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <string>
#include <vector>
#include <utility>
#include <tuple>
using namespace std;
using B=unsigned char;
constexpr int W=1536,H=536;
B bg[H][W][3],out[H][W][3];
double pi=acos(-1),t,u,sx=W/488.,sy=H/170.;
struct C{double r,g,b;};
C fire={255,141,30},gold={255,211,100},white={255,248,219},mint={54,255,169};
double r(int i){unsigned a=(i+77)*2654435761u;a=(a^(a>>16))*2246822519u;return (a^(a>>13))/4294967296.;}
double fract(double x){return x-floor(x);}
double wave(double x){return .5+.5*sin(x);}
double sat(double x){return clamp(x,0.,1.);}
void pix(int x,int y,C c,double l,bool solid=false){
 if(x<0||x>=W||y<0||y>=H)return;
 auto p=out[y][x];double a[]={c.r,c.g,c.b};
 for(int j=0;j<3;j++)p[j]=clamp(p[j]+(solid?a[j]-p[j]:a[j])*l,0.,255.);
}
void dot(double X,double Y,double A,double D,C c,double l,bool solid=false){
 X=(X-34)*sx;Y*=sy;A*=sx;D*=sy;
 for(int y=max(0,(int)floor(Y-D));y<=min(H-1,(int)ceil(Y+D));y++)
 for(int x=max(0,(int)floor(X-A));x<=min(W-1,(int)ceil(X+A));x++){
 double h=1-pow((x-X)/A,2)-pow((y-Y)/D,2);if(h>0)pix(x,y,c,h*h*l,solid);}
}
void shine(double x,double y,double s,double a,C c=gold){
 dot(x,y,s*1.7,s*1.7,c,.19*a);dot(x,y,s*1.3,1.35,c,a);dot(x,y,1.35,s,c,a);dot(x,y,2.4,2.4,white,a);}
void candle(int x,int y,int i,double scale){
 double p=u+5*i,f=.38*sin(19*p)+.29*sin(33*p)+.19*sin(47*p)+.14*sin(9*p);
 double b=.51+.46*f;
 dot(x,y,39*scale,38*scale,fire,b*.57-.16);
 dot(x,y,12*scale,19*scale,fire,b*.7-.29);
 for(double a=0;a<1;a+=.07)dot(x+scale*a*a*(1.35*sin(p*13)+.7*sin(p*22)),y+7*scale-scale*a*(20+4*f),scale*(3.8-2.6*a),3,white,.55);
}
void party(){
 int ys[]={33,24,16,26,33},xs[]={196,225,257,289,316};
 for(int i=0;i<5;i++)candle(xs[i],ys[i],i,1);
 for(int i=0;i<27;i++){
 double k=fract(t*(1+i%2)+r(i)),a=u*(3+i%5)+i;
 double X=-68+r(i+45)*590+15*sin(i+u*2)+13*k,Y=215*k-21;
 double s=2+3*r(i+10),v=cos(a);C c=i%3?gold:C{255,99,137};
 double x=(X-34)*sx,y=Y*sy;
 for(int j=-7*sx;j<=7*sx;j++)for(int h=-7*sy;h<=7*sy;h++){
 double dx=j/sx,dy=h/sy,A=dx*cos(a)+dy*sin(a),D=-dx*sin(a)+dy*cos(a);
 double m=min(s-abs(A),.35+abs(v)*1.9-abs(D));if(m>0)pix(x+j,y+h,c,min(1.,m)*(.6+.35*v)*min(1.,(1-k)*9),true);}
 }
 for(int i=0;i<14;i++)shine(r(i+34)*486,95*r(i+5),6,pow(wave(u*3+i*4),14)*.83);
}
void bats(){
 for(auto [x,y,s]:vector<tuple<int,int,double>>{{115,119,1},{207,143,.58}}){
 double v=.19*sin(7*u+x)+.12*sin(17*u+x)+.05*sin(31*u);
 dot(x,y,73*s,66*s,fire,v);dot(x,y+17*s,45*s,15*s,gold,v*1.5);
 for(int h:{-1,1})dot(x+h*22*s,y-10*s,21*s,17*s,fire,v*2);}
 for(int i=0;i<3;i++){
 double k=fract(t+i*.063),X=569-710*k,Y=32+12*i+14*sin(k*13+i)+7*cos(k*19+i);
 double s=.64+.24*i,flap=sin(u*(35+i*2)+i);
 dot(X,Y,3*s,6*s,{15,9,33},1,true);
 for(int side:{-1,1})for(double h=0;h<1;h+=.012){
 double top=Y-s*(h*14*flap+sin(pi*h)*6),bot=top+s*(1-h)*(6+3*abs(cos(h*10)));
 int x=(X+side*h*s*18-34)*sx;
 for(int j=floor(top*sy);j<=ceil(bot*sy);j++)pix(x,j,{17,9,32},.82*sat(min(j-top*sy+.6,bot*sy-j+.6)),true);}
 }
 for(int i=0;i<32;i++){double k=fract(t+i*.351);dot(60+r(i)*440+10*sin(i+u),176-74*k,1.4,2,fire,sin(k*pi));}
}
void cheers(){
 for(int i=0;i<88;i++){
 double k=fract(t*(2+i%4)+r(i)),side=i%2?1:-1,y=140-86*k;
 double x=242+side*(74-25*k+(r(3*i+6)-.5)*(11+54*k))+sin(i+u*3)*1.6;
 double s=.78+r(i+31)*1.8;dot(x,y,s,s,white,.95*sin(k*pi));dot(x+.2,y+.3,s*.53,s*.6,{126,63,2},.58*sin(k*pi),true);}
 for(int i=0;i<31;i++){double k=fract(t*2+r(i)),x=240+(r(i+38)-.5)*101*k;dot(x,49-k*134+92*k*k,1.8,2.2,gold,sin(pi*k));}
 for(int i=0;i<20;i++)shine(r(i+10)*490,r(i+35)*149,5+r(i)*9,pow(wave(u*(2+i%3)+i),12));
 shine(241,39,18,wave(4*u));shine(175,17,12,wave(3*u));shine(309,14,10,wave(3*u+2));
}
void water(int x1,int x2,int y,int depth,int i){
 for(int j=0;j<64;j++){double k=r(j+i*50),f=wave(u*(2+j%3)+j*8.73),x=x1+(x2-x1)*k+sin(u*2+j)*4;
 dot(x,y+depth*r(j*3+i)+1.3*sin(u*3+k*11),3+11*r(j),1.1,fire,(f-.34)*.8);}
}
void lantern(){
 for(int x:{16,371,454,499}){double v=.14*sin(3*u+x)+.06*sin(7*u+x);dot(x,x==371?68:x==16?58:94,x==371?80:40,58,fire,v);}
 dot(219,41,75,74,gold,.076*sin(u*2));water(68,339,136,34,3);
 for(int i=0;i<31;i++){double k=fract(t+r(i)),x=26+r(i+4)*494+11*sin(u*2+i);dot(x,151-120*k,4,4,fire,.35*sin(k*pi));dot(x,151-120*k,1.3,1.6,gold,sin(k*pi));}
}
void lotus(){
 candle(295,48,1,1.45);candle(66,61,2,.8);candle(169,39,3,.56);candle(441,30,4,.5);
 water(20,103,99,53,1);water(236,340,149,24,0);water(142,197,57,39,3);water(416,458,49,30,2);
 for(int i=0;i<3;i++){double k=fract(t+i*.36);for(int j=0;j<840;j++){double a=2*pi*j/840;
 double x=295+(20+141*k)*cos(a),y=145+(6+21*k)*sin(a);if(y>145||abs(x-295)>110)dot(x,y,1.1,.8,gold,.21*sin(k*pi));}}
 for(int i=0;i<18;i++){double k=fract(t+r(i));dot(35+440*r(i+12)+8*sin(u+i),109-91*k,1.7,1.9,gold,sin(k*pi)*wave(i+u*3));}
}
void tech(){
 vector<vector<pair<int,int>>> paths={{{0,61},{22,61},{41,81},{87,81},{105,99},{173,99}},{{55,4},{55,36},{70,51},{114,52},{128,65},{164,65}},{{0,91},{80,91},{95,103},{174,103}},{{521,43},{481,46},{459,74},{417,74},{398,94},{389,94}},{{521,60},{480,60},{465,86},{423,86},{407,102},{389,102}},{{519,130},{470,119},{412,108},{387,107}},{{519,171},{466,151},{410,130},{383,125}}};
 int i=0;for(auto &v:paths){i++;for(int j=0;j<30;j++){double f=fract(t*(3+i%2)+i*.41)-j*.007;if(f<0)break;
 double h=f*(v.size()-1);int n=h;auto[x,y]=v[n];auto[a,b]=v[n+1];double X=x+(a-x)*(h-n),Y=y+(b-y)*(h-n);
 dot(X,Y,3,3,mint,(30-j)/43.);if(!j)shine(X,Y,9,.85,mint);}}
 dot(290,73,101,57,mint,.11*sin(4*u));
 for(int i=0;i<17;i++)dot(212+7*sin(i*31),31+4*i,10+r(i)*10,1.55,mint,pow(wave(i+u*5),4)*.55);
}
void moon(){
 double f=.14*sin(4*u)+.06*sin(9*u)+.025*sin(23*u);
 dot(358+5*sin(u*4),88,91,88,fire,f+.09);dot(355,78,40,45,gold,.16+f);dot(171,75,100,100,gold,.085*sin(2*u)+.05);
 for(int i=0;i<36;i++){double p=fract(t*(1+i%2)+r(40+i)),x=37+460*r(i)+13*sin(u*2+i)+9*p,y=168-p*150+7*cos(u*3+i);
 if(x<40&&y>94)continue;
 double a=sin(pi*p)*(.23+.73*wave(u*(3+i%3)+i*5));
 dot(x,y,6,6,fire,a*.38);dot(x,y,1.9,1.9,gold,a);}
 for(auto[x,y]:vector<pair<int,int>>{{274,66},{439,45},{304,148},{413,143},{356,8},{354,77}})shine(x,y,8,pow(wave(3*u+x),14)*.8);
}
void love(){
 C ice={161,205,255},rose={255,158,246};
 for(int i=0;i<110;i++){double x=-96+610*r(i),y=5+r(i+117)*128;
 if((x<36&&y>92)||(x>144&&x<270&&y<94))continue;
 double a=pow(wave((2+i%5)*u+i*23),5);
 if(i%6==0)shine(x,y,3+4*r(i+10),a*.8,ice);else dot(x,y,1.65,1.65,white,a*.84);}
 for(int i=0;i<49;i++){double k=fract(t+i*.3871),x=52-65*sin(k*1.66*pi)+104*k*k,y=7+93*k+9*sin(k*pi);
 dot(x+13*sin(i),y+9*cos(i),2.1,2.1,rose,.8*sin(k*pi));}
 for(int i=0;i<2;i++){double k=fract(t*2+.14);for(int j=0;j<70;j++){double h=k-j*.003;if(h<0)continue;
 double x=207+(i?1:-1)*(158*(1-h)),y=98+46*pow(1-h,2);dot(x,y,3,2,i?rose:ice,(1-j/70.)*sin(h*pi)*.48);}}
 double v=pow(wave(4*u+.85),5);dot(207,47,28,28,rose,v*.46);shine(207,47,9,v,white);dot(448,89,69,68,ice,.13*wave(2*u));
 for(int i=0;i<2;i++){double k=fract(t+.50*i)*5.5;if(k>1)continue;
 for(int j=0;j<75;j++){double h=k-j*.003;if(h<0)continue;dot((i?430:115)-151*h,(i?1:3)+66*h,1.95,1.65,ice,sin(pi*k)*(1-j/75.)*.72);}}
}
void burst(int n,double x,double y,double R,double dt){
 double age=fract(t-dt/16.)*16;C col=n%3?gold:C{255,175,94};
 if(age>15.05){double h=(age-15.05)/.95;
 for(int j=0;j<26;j++){double v=h-.01*j;if(v<0)break;dot(x+5*(1-v),125-(125-y)*pow(v,.76),1.35,2.1,col,(1-j/26.)*.87);}return;}
 if(age>4.3)return;
 double v=exp(-age*2.1);dot(x,y,R*1.9,R*1.9,col,.34*v);shine(x,y,14,exp(-age*5),white);
 for(int i=0;i<84;i++){int seed=200*n+i;double a=2*pi*(i+r(seed)*.72)/84,rad=R*(.36+.68*sqrt(r(seed+100))),life=2.25+1.92*r(seed+25);
 if(age>life)continue;
 double intensity=sat((life-age)/1.45)*(.71+.27*sin(age*8+seed)),dx=rad*cos(a),dy=.85*rad*sin(a);
 for(int j=0;j<22;j++){double f=age-j*(.022+.009*age);if(f<0)break;double m=1-exp(-1.48*f),X=x+m*dx,Y=y+m*dy+2.7*f*f;
 if(Y>116||abs(X-345)<7)continue;
 double b=intensity*(1-j/22.)*(j==0?1.:.32);dot(X,Y,1.52,1.52,j<2?gold:fire,b);
 if(j==0)dot(X,Y,3.8,3.8,fire,.21*intensity);}}
 for(int j=0;j<20;j++)dot(x+18*sin(j*16.),154+j*.8,11,1.35,col,.3*wave(j+age*6)*exp(-age*.8));
}
void eve(){
 for(int i=0;i<95;i++)dot(42+r(i)*474,153+r(i+24)*18,3+8*r(i+3),1.3,gold,.38*sin(5*u+i));
 for(int i=0;i<34;i++)dot(11+r(i)*473,5+61*r(i+91),1.3,1.4,white,.5*wave(2*u+i));
 burst(1,106,36,55,0);burst(2,452,40,56,2.1);burst(3,235,31,50,4.2);burst(4,4,45,48,6.1);burst(5,300,49,34,7.8);burst(6,442,33,65,9.65);burst(7,111,42,55,11.6);burst(8,208,49,33,13.1);burst(9,258,25,41,14.2);
}
int main(int argc,char**argv){
 if(argc!=3)return 1;
 string id=argv[1];void(*draw)()=nullptr;
 vector<pair<string,void(*)()>> funs={{"birthday",party},{"halloween",bats},{"newyear",cheers},{"lantern",lantern},{"vulan",lotus},{"programmer",tech},{"moon",moon},{"qixi",love},{"eve",eve}};
 for(auto &[name,f]:funs)if(id==name)draw=f;
 if(!draw)return 2;
 FILE*f=fopen(argv[2],"rb");if(!f)return 3;bool ok=fread(bg,1,sizeof bg,f)==sizeof bg;fclose(f);if(!ok)return 4;
 int frames=id=="moon"||id=="qixi"||id=="eve"?960:720;
 for(int n=0;n<frames;n++){t=n/double(frames);u=t*pi*2;copy(&bg[0][0][0],&bg[0][0][0]+sizeof(bg),&out[0][0][0]);draw();if(fwrite(out,1,sizeof out,stdout)!=sizeof out)return 5;}
}
