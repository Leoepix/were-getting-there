const {app,BrowserWindow,ipcMain,dialog,utilityProcess}=require('electron');
const fs=require('fs'),path=require('path'),net=require('net');
let launcher,game,server,launching=false;
const url='http://127.0.0.1:8123';
const root=path.join(__dirname,'game');
const valid=root=>['js/game.js','index.html','audio','lib/three.min.js'].every(x=>fs.existsSync(path.join(root,x)));
const options={contextIsolation:true,nodeIntegration:false,sandbox:true};
app.whenReady().then(()=>{

 launcher=new BrowserWindow({width:620,height:600,minHeight:530,minWidth:490,autoHideMenuBar:true,backgroundColor:'#101e30',webPreferences:{...options,preload:path.join(__dirname,'preload.js')}});
 launcher.webContents.on('will-navigate',e=>e.preventDefault());
 launcher.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 launcher.loadFile(path.join(__dirname,'index.html'));
});
function stop(){if(server){server.kill();server=null}}
app.on('before-quit',stop);
app.on('window-all-closed',()=>app.quit());
ipcMain.handle('start',async(e,{name,room,mode,address})=>{
 if(e.sender!==launcher.webContents||launching||game)return;
 launching=true;
 try{
  if(!valid(root))throw Error('Game files missing. Download the latest release and try again.');
  if(mode==='join'&&!/^(?:localhost|(?:\d{1,3}\.){3}\d{1,3})(?::\d{1,5})?$/.test(address))throw Error('Enter an IPv4 address, optionally followed by a port.');
  await new Promise((resolve,reject)=>{
   const s=net.createServer();s.once('error',()=>reject(Error('Close the other game or server using port 8123.')));
   s.listen(8123,'127.0.0.1',()=>s.close(resolve));
  });
  server=utilityProcess.fork(path.join(__dirname,'server/server.js'),['--local'],{env:{...process.env,PORT:'8123',WGT_ROOT:root,WGT_BUILD:fs.readFileSync(path.join(__dirname,'version.txt'),'utf8').trim(),WGT_DATA:app.getPath("userData")}});
  let status;
  for(let i=0;i<80&&!status;i++){
   await new Promise(r=>setTimeout(r,150));
   try{const res=await fetch(url+'/lan',mode==='host'?{method:'POST',headers:{'x-wgt':'lan','content-type':'application/json'},body:JSON.stringify({open:true,room})}:{});if(res.ok)status=await res.json()}catch{}
  }
  if(!status||!status.host)throw Error('Could not launch the game server.');
  game=new BrowserWindow({width:1360,height:820,autoHideMenuBar:true,backgroundColor:'#101e30',webPreferences:{...options,preload:path.join(__dirname,"desktop.js")}});
  game.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  game.webContents.on('will-navigate',(event,to)=>{if(new URL(to).origin!==url)event.preventDefault()});
  game.on('closed',()=>{game=null;stop();if(!launcher.isDestroyed())launcher.show()});
  if(mode!=='solo'){
    const join={name:name.slice(0,16)||'Rider',room:status.room||room||'philly',server:mode==='join'?address:''};
    game.webContents.on('did-finish-load',()=>game.webContents.executeJavaScript('(()=>{const id=setInterval(()=>{if(typeof Game==="object"&&Game.playing()&&!UI.fading){clearInterval(id);if(!Net.want)Net.join('+JSON.stringify(join)+')}},400)})()').catch(()=>{}));
  }
  await game.loadURL(url);
  launcher.hide();
  if(mode==='host')dialog.showMessageBox(game,{message:'Room '+status.room,detail:'Join from another computer on this network using '+(status.urls.join(' or ')||'your LAN IP and port 8123')+'. Select Continue or New ride to enter.'});
 }catch(err){if(game)game.close();stop();return err.message}finally{launching=false}
});
