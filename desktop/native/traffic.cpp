// Vehicle footprints refreshed once per traffic tick and after each move.
// Keep the record layout in sync with desktop/native/traffic.py.
struct Body { double x,z,y,s,c,w,l,fade; };
static Body bodies[128];
extern "C" Body* footprints(){return bodies;}
extern "C" int blocked(int count,int skip,double x,double z,double y,double pad,double fade){
    for(int i=0;i<count && i<128;i++){
        const Body& b=bodies[i];
        if(i==skip || b.fade<=fade || __builtin_fabs(y-b.y)>=2.1)continue;
        const double dx=x-b.x,dz=z-b.z;
        if(__builtin_fabs(dx)>b.l+b.w+2*pad || __builtin_fabs(dz)>b.l+b.w+2*pad)continue;
        if(__builtin_fabs(dx*b.c-dz*b.s)<b.w+pad && __builtin_fabs(dx*b.s+dz*b.c)<b.l+pad)return 1;
    }
    return 0;
}
