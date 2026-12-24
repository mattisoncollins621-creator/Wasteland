#include <math.h>
#include <stdlib.h>
#include <string.h>
// V: n*3 view-space already projected x,y in pixels, z depth (smaller = nearer); C: n*3 colour multiplier; UV n*2; tex th*tw*3 uint8 or null
void rast(int nt,const int*T,const float*V,const float*C,const float*UV,const unsigned char*tex,int tw,int th,int W,int H,unsigned char*out,float*zb,int cull,int*idb){
  for(int t=0;t<nt;t++){const int*q=T+3*t;const float*a=V+3*q[0],*b=V+3*q[1],*c=V+3*q[2];
    float area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]); if(fabsf(area)<1e-9f)continue; if(cull&&area>0)continue;
    int x0=floorf(fminf(a[0],fminf(b[0],c[0]))),x1=ceilf(fmaxf(a[0],fmaxf(b[0],c[0]))),y0=floorf(fminf(a[1],fminf(b[1],c[1]))),y1=ceilf(fmaxf(a[1],fmaxf(b[1],c[1])));
    if(x0<0)x0=0;if(y0<0)y0=0;if(x1>W-1)x1=W-1;if(y1>H-1)y1=H-1;
    for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){float px=x+.5f,py=y+.5f;
      float w0=((b[0]-px)*(c[1]-py)-(b[1]-py)*(c[0]-px))/area,w1=((c[0]-px)*(a[1]-py)-(c[1]-py)*(a[0]-px))/area,w2=1-w0-w1;
      if(w0<-1e-5f||w1<-1e-5f||w2<-1e-5f)continue; float z=w0*a[2]+w1*b[2]+w2*c[2]; int i=y*W+x; if(z>=zb[i])continue; zb[i]=z; if(idb)idb[i]=t;
      float s[3]={1,1,1}; if(tex){float u=w0*UV[2*q[0]]+w1*UV[2*q[1]]+w2*UV[2*q[2]],v=w0*UV[2*q[0]+1]+w1*UV[2*q[1]+1]+w2*UV[2*q[2]+1]; float fx=u*tw-.5f,fy=v*th-.5f; int ix=floorf(fx),iy=floorf(fy); float dx=fx-ix,dy=fy-iy; 
        #define TX(X,Y,k) tex[3*((Y<0?0:Y>th-1?th-1:Y)*tw+(X<0?0:X>tw-1?tw-1:X))+k]
        for(int k=0;k<3;k++)s[k]=((TX(ix,iy,k)*(1-dx)+TX(ix+1,iy,k)*dx)*(1-dy)+(TX(ix,iy+1,k)*(1-dx)+TX(ix+1,iy+1,k)*dx)*dy)/255.f;}
      for(int k=0;k<3;k++){float v=s[k]*(w0*C[3*q[0]+k]+w1*C[3*q[1]+k]+w2*C[3*q[2]+k])*255; out[3*i+k]=v<0?0:v>255?255:v;}
    }}}
// k values by point spread over the triangles in a picture (a point's place in it: XY n*2, in pixels). hit: which triangle (or -1).
void spread(int nt,const int*T,const float*XY,const float*A,int k,int W,int H,float*out,int*hit,float grow){
  for(int t=0;t<nt;t++){const int*q=T+3*t;const float*a=XY+2*q[0],*b=XY+2*q[1],*c=XY+2*q[2];
    float area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]); if(fabsf(area)<1e-9f)continue;
    int x0=floorf(fminf(a[0],fminf(b[0],c[0]))-grow),x1=ceilf(fmaxf(a[0],fmaxf(b[0],c[0]))+grow),y0=floorf(fminf(a[1],fminf(b[1],c[1]))-grow),y1=ceilf(fmaxf(a[1],fmaxf(b[1],c[1]))+grow);
    if(x0<0)x0=0;if(y0<0)y0=0;if(x1>W-1)x1=W-1;if(y1>H-1)y1=H-1;
    float la=hypotf(c[0]-b[0],c[1]-b[1])/fabsf(area),lb=hypotf(a[0]-c[0],a[1]-c[1])/fabsf(area),lc=hypotf(b[0]-a[0],b[1]-a[1])/fabsf(area);
    for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){float px=x+.5f,py=y+.5f;
      float w0=((b[0]-px)*(c[1]-py)-(b[1]-py)*(c[0]-px))/area,w1=((c[0]-px)*(a[1]-py)-(c[1]-py)*(a[0]-px))/area,w2=1-w0-w1;
      int in=w0>=0&&w1>=0&&w2>=0; if(!in&&(w0<-grow*la||w1<-grow*lb||w2<-grow*lc))continue; int i=y*W+x; if(!in&&hit[i]>=0)continue; 
      hit[i]=t; for(int j=0;j<k;j++)out[i*k+j]=w0*A[q[0]*k+j]+w1*A[q[1]*k+j]+w2*A[q[2]*k+j];}}
}
