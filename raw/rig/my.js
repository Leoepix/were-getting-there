window.WAIT=ms=>new Promise(r=>setTimeout(r,ms));
window.AER=(x,z,h=70,back=70,day=.5)=>()=>{TT.fly(x,z+back,h,x,z,0,day);const y=terr(x,z);W.cam.position.set(x,y+h,z+back);W.cam.lookAt(x,y,z);W.cam.updateMatrixWorld(true);return (x|0)+','+(z|0)+' '+LLL(x,z)};
window.ROW=(name,list,cols=2,w=720,h=430)=>TT.shot(name,list,cols,w,h);
