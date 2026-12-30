const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('localGame',{start:q=>ipcRenderer.invoke('start',q)});
