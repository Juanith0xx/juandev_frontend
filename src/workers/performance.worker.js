import { cpuWork, benchmarkMembership } from '../services/performanceLab.js';
self.onmessage=({data})=>{
  try {
    if(data.kind==='membership'){self.postMessage({ok:true,result:benchmarkMembership(data.size)});return;}
    if(data.kind!=='cpu')throw new Error('Prueba desconocida.');
    const start=performance.now();const checksum=cpuWork(data.size);
    self.postMessage({ok:true,result:{computeMs:performance.now()-start,checksum}});
  }catch(error){self.postMessage({ok:false,error:error.message});}
};
