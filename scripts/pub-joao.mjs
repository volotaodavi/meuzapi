const IG='17841472666653774', G='https://graph.facebook.com/v23.0';
const cap=(await import('fs')).readFileSync('/home/user/meuzapi/marketing/reel/auto/joao-academia/legenda.txt','utf8').trim();
const post=(p,b)=>fetch(G+p,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)}).then(r=>r.json());
const c=await post('/'+IG+'/media',{media_type:'REELS',video_url:'https://raw.githubusercontent.com/volotaodavi/meuzapi/bd9e2fed3eb80b5b369c917b84a6d23fd4bb7076/marketing/reel/auto/2026-12-23-joao-academia.mp4',caption:cap,share_to_feed:true});
if(!c.id){console.log('ERRO',JSON.stringify(c.error&&c.error.message));process.exit(1)}
let s;for(let i=0;i<40;i++){await new Promise(r=>setTimeout(r,15000));s=await fetch(G+'/'+c.id+'?fields=status_code').then(r=>r.json());if(s.status_code==='FINISHED'||s.status_code==='ERROR')break}
if(s.status_code!=='FINISHED'){console.log('ERRO status',s.status_code);process.exit(1)}
const p=await post('/'+IG+'/media_publish',{creation_id:c.id});
const l=await fetch(G+'/'+p.id+'?fields=permalink').then(r=>r.json());console.log('OK',l.permalink);
