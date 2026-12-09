const HTML = `<!DOCTYPE html>
<html lang="ur" dir="rtl">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#0b2118"><title>SUK Admin Panel</title>
<style>
*{box-sizing:border-box}body{margin:0;padding:16px;background:#0b2118;color:#f6f2e8;font-family:Tahoma,Arial,sans-serif;line-height:1.8}.box{max-width:720px;margin:20px auto;background:#173528;padding:22px;border:1px solid #d9b66d;border-radius:16px}h2,h3{text-align:center;color:#d9b66d}label{display:block;margin-top:12px}input,textarea{display:block;width:100%;padding:13px;margin-top:6px;border:1px solid #d9b66d;border-radius:8px;background:#f6f2e8;color:#17251d;font-size:16px}textarea{min-height:220px;resize:vertical}button{display:block;width:100%;padding:13px;margin-top:13px;border:0;border-radius:8px;background:#d9b66d;color:#0b2118;font-weight:bold;font-size:16px;cursor:pointer}button:disabled{opacity:.55}#msg{margin-top:16px;text-align:center;overflow-wrap:anywhere}.hint{font-size:13px;color:#d8dfd9}#preview{display:none;max-width:100%;max-height:260px;margin:12px auto;border-radius:10px}#result{display:none;margin-top:18px;padding:14px;background:#0b2118;border:1px solid #d9b66d;border-radius:10px}#result a{color:#f1d18b;overflow-wrap:anywhere}
</style></head>
<body><main class="box"><h2>سردار عثمان کشمیری آفیشل</h2><h3>محفوظ ایڈمن پینل</h3>
<section id="login"><label>ایڈمن پاس ورڈ<input id="password" type="password" autocomplete="current-password" placeholder="Admin Password"></label><button id="loginBtn" onclick="login()">لاگ اِن کریں</button></section>
<section id="panel" hidden><h3>نیا مضمون شائع کریں</h3>
<label>مضمون کا عنوان<input id="title" maxlength="200" placeholder="مضمون کا عنوان"></label>
<label>تاریخ<input id="date" type="date"></label>
<label>مختصر تعارف<input id="summary" maxlength="1000" placeholder="مختصر تعارف"></label>
<label>مکمل مضمون<textarea id="body" maxlength="30000" placeholder="اپنا مکمل مضمون یہاں لکھیں"></textarea></label>
<label>مضمون کی تصویر منتخب کریں<input id="image" type="file" accept="image/jpeg,image/png,image/webp,image/gif"></label><div class="hint">تصویر اختیاری ہے۔ زیادہ سے زیادہ سائز 4 MB ہے۔</div><img id="preview" alt="تصویر کا پیش منظر">
<button id="publishBtn" onclick="publish()">مضمون شائع کریں</button><button onclick="logout()">لاگ آؤٹ</button>
<div id="result"><strong>مضمون شائع ہو گیا ہے۔</strong><p><a id="articleLink" target="_blank" rel="noopener">مضمون کھولیں</a></p><button onclick="shareArticle()">مضمون شیئر کریں</button></div>
</section><div id="msg" role="status"></div></main>
<script>
const $=id=>document.getElementById(id);
$('date').value=new Date().toISOString().slice(0,10);
$('image').addEventListener('change',()=>{const f=$('image').files[0];if(!f){$('preview').style.display='none';return;}if(f.size>4*1024*1024){$('msg').textContent='تصویر 4 MB سے چھوٹی منتخب کریں۔';$('image').value='';$('preview').style.display='none';return;}const u=URL.createObjectURL(f);$('preview').src=u;$('preview').style.display='block';$('msg').textContent='';});
async function api(path,data){const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});let d={};try{d=await r.json();}catch(e){}if(!r.ok)throw new Error(d.error||('درخواست ناکام: '+r.status));return d;}
async function login(){const b=$('loginBtn');b.disabled=true;$('msg').textContent='لاگ اِن ہو رہا ہے...';try{await api('/api/login',{password:$('password').value});$('login').hidden=true;$('panel').hidden=false;$('msg').textContent='لاگ اِن کامیاب';}catch(e){$('msg').textContent=e.message;}finally{b.disabled=false;}}
async function fileBase64(file){return await new Promise((resolve,reject)=>{const rd=new FileReader();rd.onload=()=>resolve(String(rd.result).split(',')[1]||'');rd.onerror=()=>reject(new Error('تصویر نہیں پڑھی جا سکی'));rd.readAsDataURL(file);});}
async function publish(){const b=$('publishBtn');const data={title:$('title').value.trim(),date:$('date').value,summary:$('summary').value.trim(),body:$('body').value.trim()};if(!data.title||!data.date||!data.body){$('msg').textContent='عنوان، تاریخ اور مضمون لازمی ہیں۔';return;}const f=$('image').files[0];if(f&&f.size>4*1024*1024){$('msg').textContent='تصویر 4 MB سے چھوٹی ہونی چاہیے۔';return;}b.disabled=true;$('result').style.display='none';$('msg').textContent='مضمون شائع ہو رہا ہے، براہِ کرم انتظار کریں...';try{if(f){data.image={name:f.name,type:f.type,data:await fileBase64(f)};}const d=await api('/api/publish',data);$('msg').textContent='مضمون کامیابی سے شائع ہو گیا!';$('articleLink').href=d.articleUrl;$('articleLink').textContent=d.articleUrl;$('result').style.display='block';}catch(e){$('msg').textContent=e.message;}finally{b.disabled=false;}}
async function shareArticle(){const url=$('articleLink').href;try{if(navigator.share){await navigator.share({title:$('title').value,text:$('summary').value,url});}else if(navigator.clipboard){await navigator.clipboard.writeText(url);$('msg').textContent='مضمون کا لنک کاپی ہو گیا ہے۔';}else{$('msg').textContent='لنک: '+url;}}catch(e){if(e.name!=='AbortError')$('msg').textContent='لنک: '+url;}}
async function logout(){try{await fetch('/api/logout',{method:'POST'});}catch(e){}$('panel').hidden=true;$('login').hidden=false;$('password').value='';$('msg').textContent='آپ لاگ آؤٹ ہو گئے ہیں۔';}
</script></body></html>`;

const enc = new TextEncoder();

function b64(bytes){
 let s='';
 for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));
 return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}

function unb64(s){
 s=s.replace(/-/g,'+').replace(/_/g,'/');
 s+='='.repeat((4-s.length%4)%4);
 return Uint8Array.from(atob(s),c=>c.charCodeAt(0));
}

async function sign(value,password){
 const key=await crypto.subtle.importKey('raw',enc.encode(password),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 return b64(new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode(value))));
}

async function makeSession(password){
 const payload=b64(enc.encode(JSON.stringify({exp:Date.now()+8*60*60*1000})));
 return payload+'.'+await sign(payload,password);
}

async function checkSession(request,env){
 const cookie=request.headers.get('Cookie')||'';
 const match=cookie.match(/suk_session=([^;]+)/);
 if(!match)return false;
 const parts=match[1].split('.');
 if(parts.length!==2)return false;
 const expected=await sign(parts[0],env.ADMIN_PASSWORD);
 if(parts[1]!==expected)return false;
 try{return JSON.parse(new TextDecoder().decode(unb64(parts[0]))).exp>Date.now();}
 catch(e){return false;}
}

function json(data,status=200,headers={}){
 return new Response(JSON.stringify(data),{
  status,
  headers:{'Content-Type':'application/json; charset=UTF-8','Cache-Control':'no-store',...headers}
 });
}

function utf8Base64(value){
 const bytes=new TextEncoder().encode(value);
 let binary='';
 for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
 return btoa(binary);
}

async function githubPut(env,path,content,message){
 const url='https://api.github.com/repos/'+encodeURIComponent(env.GITHUB_OWNER)+'/'+encodeURIComponent(env.GITHUB_REPO)+'/contents/'+path.split('/').map(encodeURIComponent).join('/');
 const r=await fetch(url,{
  method:'PUT',
  headers:{
   Authorization:'Bearer '+env.GITHUB_TOKEN,
   'User-Agent':'SUK-Admin-Panel',
   Accept:'application/vnd.github+json',
   'X-GitHub-Api-Version':'2022-11-28',
   'Content-Type':'application/json'
  },
  body:JSON.stringify({message,content,branch:env.GITHUB_BRANCH||'main'})
 });
 if(!r.ok){
  const t=await r.text();
  throw new Error('GitHub API '+r.status+': '+t.slice(0,350));
 }
 return await r.json();
}

function yamlQuote(s){
 return JSON.stringify(String(s).replace(/\r/g,'').replace(/\n/g,' '));
}

function slugify(s){
 return s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,55)||'article';
}

export default {
 async fetch(request,env){
  const url=new URL(request.url);
  const safe={
   'X-Content-Type-Options':'nosniff',
   'X-Frame-Options':'DENY',
   'Referrer-Policy':'no-referrer'
  };

  if(request.method==='GET'&&url.pathname==='/'){
   return new Response(HTML,{headers:{'Content-Type':'text/html;charset=UTF-8','Cache-Control':'no-store',...safe}});
  }

  if(request.method==='POST'&&url.pathname==='/api/login'){
   try{
    const d=await request.json();
    if(!env.ADMIN_PASSWORD)return json({error:'ADMIN_PASSWORD secret configured نہیں ہے۔'},500);
    if(d.password!==env.ADMIN_PASSWORD)return json({error:'پاس ورڈ درست نہیں۔'},401);
    const token=await makeSession(env.ADMIN_PASSWORD);
    return json({ok:true},200,{
     'Set-Cookie':'suk_session='+token+'; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800'
    });
   }catch(e){return json({error:'لاگ اِن کی درخواست درست نہیں۔'},400);}
  }

  if(request.method==='POST'&&url.pathname==='/api/logout'){
   return json({ok:true},200,{
    'Set-Cookie':'suk_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0'
   });
  }

  if(request.method==='POST'&&url.pathname==='/api/publish'){
   if(!await checkSession(request,env))return json({error:'سیشن ختم ہو گیا ہے، دوبارہ لاگ اِن کریں۔'},401);
   if(!env.GITHUB_TOKEN||!env.GITHUB_OWNER||!env.GITHUB_REPO)return json({error:'GitHub کی ضروری سیٹنگ موجود نہیں۔'},500);

   try{
    const d=await request.json();
    const title=String(d.title||'').trim();
    const date=String(d.date||'');
    const summary=String(d.summary||'').trim();
    const body=String(d.body||'').trim();

    if(!title||!date||!body)return json({error:'عنوان، تاریخ اور مضمون لازمی ہیں۔'},400);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return json({error:'تاریخ درست نہیں۔'},400);
    if(title.length>200||summary.length>1000||body.length>30000)return json({error:'مضمون یا عنوان مقررہ حد سے بڑا ہے۔'},400);

    let imagePath='';

    if(d.image){
     const im=d.image;
     if(!im.data||typeof im.data!=='string'||im.data.length>Math.ceil(4*1024*1024*4/3)+100)return json({error:'تصویر 4 MB سے بڑی ہے یا درست نہیں۔'},400);
     const extMap={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif'};
     const ext=extMap[im.type];
     if(!ext)return json({error:'صرف JPG، PNG، WEBP یا GIF تصویر منتخب کریں۔'},400);
     const imageName='media/'+date+'-'+Date.now()+'.'+ext;
     await githubPut(env,imageName,im.data,'Upload article image');
     imagePath='/'+imageName;
    }

    const filename='articles/'+date+'-'+slugify(title)+'-'+Date.now()+'.md';
    let md='---\n'+'title: '+title.replace(/[\r\n]/g,' ')+'\n'+'date: '+date+'\n'+'summary: '+yamlQuote(summary)+'\n';
    if(imagePath)md+='image: '+yamlQuote(imagePath)+'\n';
    md+='---\n\n'+body+'\n';

    await githubPut(env,filename,utf8Base64(md),'Publish article: '+title);

    const file=filename.split('/').pop();
    const articleUrl='https://usmankhan13121986-max.github.io/Sardar-Usman-Kashmiri-Official/article.html?file='+encodeURIComponent(file);

    return json({ok:true,file,image:imagePath,articleUrl});
   }catch(e){
    return json({error:e.message||'مضمون شائع نہیں ہو سکا۔'},500);
   }
  }

  return new Response('Not Found',{status:404,headers:safe});
 }
};
