// เซิร์ฟเวอร์เกม Wire&Radio relay's GAME (ไม่ต้องติดตั้งแพ็กเกจเพิ่ม ใช้ Node.js 16+)
const http=require('http'),fs=require('fs'),path=require('path'),os=require('os'),crypto=require('crypto');
const PORT=process.env.PORT||3000;
const KEY=(process.env.HOST_KEY||'').trim()||crypto.randomBytes(4).toString('hex');
const isHost=req=>{try{return decodeURIComponent(req.headers['x-key']||'')===KEY}catch(e){return false}};
let store={};const clients=new Set();
const bcast=()=>{const m='data: '+JSON.stringify(store)+'\n\n';clients.forEach(r=>r.write(m))};
const QR=`<!DOCTYPE html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>QR</title>
<body style="margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;background:linear-gradient(#12062b,#6b3fc0);color:#ffd966;font-family:sans-serif;text-align:center">
<h1>🎆 สแกนเพื่อเข้าเล่นเกม 🎆</h1><div id=q style="background:#fff;padding:20px;border-radius:24px"></div><p id=u style="color:#e9dbff;font-size:20px"></p>
<script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"></script>
<script>const u=location.origin+'/';new QRCode(document.getElementById('q'),{text:u,width:Math.min(420,innerWidth-80),height:Math.min(420,innerWidth-80),colorDark:'#2d1362'});document.getElementById('u').textContent=u</script></body>`;
http.createServer((req,res)=>{
 const u=new URL(req.url,'http://x');
 if(u.pathname==='/events'){
  res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache',Connection:'keep-alive','X-Accel-Buffering':'no'});
  res.write('data: '+JSON.stringify(store)+'\n\n');clients.add(res);req.on('close',()=>clients.delete(res));return}
 if(u.pathname==='/check'){res.statusCode=isHost(req)?200:403;return res.end('')}
 if(u.pathname==='/api'&&req.method==='POST'){
  let b='';req.on('data',c=>{b+=c;if(b.length>1e5)req.destroy()});
  req.on('end',()=>{try{
   const {op,path:p,data}=JSON.parse(b),host=isHost(req);
   if(!/^(game\/state|players\/[\w-]+|picks\/[\w-]+)$/.test(p)||typeof data!=='object')throw 0;
   if(p.startsWith('game/')&&!host)throw 0;
   let d=data;
   if(p.startsWith('players/')&&!host){if(op==='update')throw 0;d={name:String(data.name||'').slice(0,16),score:(store[p]||{}).score||0}}
   if(p.startsWith('picks/')){const g=store['game/state']||{};if(g.phase!=='guess'||Date.now()>g.endsAt+1500)throw 0;
    d={round:g.round,value:Math.max(0,Math.min(100,Math.round(+data.value)||0)),name:String(data.name||'').slice(0,16)}}
   store[p]=op==='update'?{...(store[p]||{}),...d}:d;bcast();res.end('ok')
  }catch(e){res.statusCode=403;res.end('no')}});return}
 if(u.pathname==='/qr'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(QR)}
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
 fs.createReadStream(path.join(__dirname,'public','index.html')).pipe(res);
}).listen(PORT,()=>{
 const ips=Object.values(os.networkInterfaces()).flat().filter(i=>i.family==='IPv4'&&!i.internal).map(i=>i.address);
 console.log('\n🎆 เกมพร้อมแล้ว!');
 (ips.length?ips:['localhost']).forEach(ip=>{
  console.log(`\n🎮 ลิงก์ผู้เล่น : http://${ip}:${PORT}/`);
  console.log(`📺 หน้า QR Code : http://${ip}:${PORT}/qr`);
  console.log(`👑 ลิงก์ผู้จัด  : http://${ip}:${PORT}/?host=${KEY}#host`)});
 console.log('\n(เก็บลิงก์ผู้จัดไว้คนเดียวนะ)\n')});
