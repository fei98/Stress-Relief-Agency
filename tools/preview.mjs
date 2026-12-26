// Local preview only. Do not expose the workspace or other files.
import http from 'node:http';
import fs from 'node:fs';
const file=new URL('../index.html',import.meta.url);
const port=Number(process.argv[2]??8080);
const server=http.createServer((req,res)=>{
  const url=(req.url||'/').split('?')[0];
  if(!['/','/index.html'].includes(url)||!['HEAD','GET'].includes(req.method)){
    res.writeHead(404);res.end();return
  }
  fs.readFile(file,(err,content)=>{
    if(err){res.writeHead(503);res.end('Run node tools/build.mjs first.');return}
    res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store',
      'content-length':content.length,'x-content-type-options':'nosniff'});
    res.end(req.method==='HEAD'?undefined:content)
  })
});
server.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/'));
