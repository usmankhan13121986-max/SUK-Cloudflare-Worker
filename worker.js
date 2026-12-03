const HTML = `<!DOCTYPE html>
<html lang="ur" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>SUK Admin Panel</title>
<style>
body{margin:0;background:#0b2118;color:#f6f2e8;font-family:Arial,sans-serif;padding:20px}
.box{max-width:650px;margin:35px auto;background:#173528;padding:25px;border-radius:15px}
h2{color:#d9b66d;text-align:center}
input,textarea{width:100%;box-sizing:border-box;padding:13px;margin:9px 0;border:1px solid #d9b66d;border-radius:7px;background:#f6f2e8;font-size:16px}
textarea{height:180px}
button{width:100%;padding:14px;background:#d9b66d;color:#0b2118;border:0;border-radius:7px;font-size:17px;font-weight:bold;margin-top:12px}
#msg{text-align:center;margin-top:15px}
</style>
</head>
<body>
<div class="box">
<h2>سردار عثمان کشمیری آفیشل</h2>
<h3 style="text-align:center">Admin Panel</h3>
<div id="login">
<input id="password" type="password" placeholder="Admin Password">
<button onclick="login()">Login</button>
</div>
<div id="panel" hidden>
<h3>نیا مضمون شائع کریں</h3>
<input id="title" placeholder="مضمون کا عنوان">
<input id="date" type="date">
<input id="summary" placeholder="مختصر تعارف">
<textarea id="body" placeholder="مضمون یہاں لکھیں"></textarea>
<button onclick="publish()">Publish Article</button>
<button onclick="logout()">Logout</button>
</div>
<div id="msg"></div>
</div>
<script>
const $=id=>document.getElementById(id);
async function login(){
$('msg').textContent='Logging in...';
let r=await fetch('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:$('password').value})});
let d=await r.json();
if(d.ok){$('login').hidden=true;$('panel').hidden=false;$('msg').textContent='Login successful';}
else $('msg').textContent=d.error||'Login failed';
}
async function publish(){
let data={title:$('title').value,date:$('date').value,summary:$('summary').value,body:$('body').value};
$('msg').textContent='Publishing...';
let r=await fetch('/api/publish',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
let d=await r.json();
$('msg').textContent=d.ok?'مضمون کامیابی سے شائع ہوگیا!':(d.error||'Publishing failed');
}
async function logout(){
await fetch('/api/logout',{method:'POST'});
$('panel').hidden=true;$('login').hidden=false;$('msg').textContent='Logged out';
}
</script>
</body>
</html>`;

const enc = new TextEncoder();

function b64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 8192) {
    s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}

function unb64(s) {
  s = s.replace(/-/g,'+').replace(/_/g,'/');
  s += '='.repeat((4 - s.length % 4) % 4);
  return Uint8Array.from(atob(s),c=>c.charCodeAt(0));
}

async function sign(value,password) {
  const key = await crypto.subtle.importKey(
    'raw', enc.encode(password),
    {name:'HMAC',hash:'SHA-256'},false,['sign']
  );
  return b64(new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode(value))));
}

async function makeSession(password) {
  const payload = b64(enc.encode(JSON.stringify({
    exp:Date.now()+8*60*60*1000
  })));
  return payload+'.'+await sign(payload,password);
}

async function checkSession(request,env) {
  const cookie = request.headers.get('Cookie') || '';
  const match = cookie.match(/suk_session=([^;]+)/);
  if(!match) return false;
  const parts = match[1].split('.');
  if(parts.length!==2) return false;
  const expected = await sign(parts[0],env.ADMIN_PASSWORD);
  if(parts[1]!==expected) return false;
  try {
    const data = JSON.parse(new TextDecoder().decode(unb64(parts[0])));
    return data.exp>Date.now();
  } catch(e) { return false; }
}

function response(data,status=200,headers={}) {
  return new Response(JSON.stringify(data),{
    status,
    headers:{'Content-Type':'application/json',...headers}
  });
}

export default {
async fetch(request,env) {
  const url = new URL(request.url);
  const headers = {
    'X-Content-Type-Options':'nosniff',
    'X-Frame-Options':'DENY',
    'Referrer-Policy':'no-referrer'
  };

  if(request.method==='GET' && url.pathname==='/') {
    return new Response(HTML,{headers:{'Content-Type':'text/html;charset=UTF-8',...headers}});
  }

  if(request.method==='POST' && url.pathname==='/api/login') {
    try {
      const data = await request.json();
      if(!env.ADMIN_PASSWORD) return response({error:'Admin password not configured'},500);
      if(data.password!==env.ADMIN_PASSWORD) return response({error:'Incorrect password'},401);
      const token = await makeSession(env.ADMIN_PASSWORD);
      return response({ok:true},200,{
        'Set-Cookie':'suk_session='+token+'; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800'
      });
    } catch(e) { return response({error:'Login error'},400); }
  }

  if(request.method==='POST' && url.pathname==='/api/logout') {
    return response({ok:true},200,{
      'Set-Cookie':'suk_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0'
    });
  }

  if(request.method==='POST' && url.pathname==='/api/publish') {
    if(!await checkSession(request,env)) {
      return response({error:'Please login again'},401);
    }

    if(!env.GITHUB_TOKEN || !env.GITHUB_OWNER || !env.GITHUB_REPO) {
      return response({error:'GitHub settings are missing'},500);
    }

    try {
      const data = await request.json();
      const title = String(data.title||'').trim();
      const date = String(data.date||'');
      const summary = String(data.summary||'').trim();
      const body = String(data.body||'').trim();

      if(!title || !date || !body) {
        return response({error:'Title, date and article are required'},400);
      }

      if(!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return response({error:'Invalid date'},400);
      }

      if(title.length>200 || summary.length>1000 || body.length>30000) {
        return response({error:'Text is too long'},400);
      }

      const slug = title.toLowerCase()
        .replace(/[^a-z0-9]+/g,'-')
        .replace(/^-|-$/g,'').slice(0,60)
        || 'article-'+Date.now();

      const filename = 'articles/'+date+'-'+slug+'-'+Date.now()+'.md';

      const content =
`---
title: "${title.replace(/\\/g,'\\\\').replace(/"/g,'\\"').replace(/\n/g,' ')}"
date: ${date}
summary: "${summary.replace(/\\/g,'\\\\').replace(/"/g,'\\"').replace(/\n/g,' ')}"
---

${body}
`;

      const encoded = btoa(unescape(encodeURIComponent(content)));

      const apiUrl =
        'https://api.github.com/repos/' +
        encodeURIComponent(env.GITHUB_OWNER) + '/' +
        encodeURIComponent(env.GITHUB_REPO) +
        '/contents/' +
        filename.split('/').map(encodeURIComponent).join('/');

      const gh = await fetch(apiUrl,{
        method:'PUT',
        headers:{
          'Authorization':'Bearer '+env.GITHUB_TOKEN,
          'Accept':'application/vnd.github+json',
          'X-GitHub-Api-Version':'2022-11-28',
          'Content-Type':'application/json'
        },
        body:JSON.stringify({
          message:'Publish article: '+title,
          content:encoded,
          branch:env.GITHUB_BRANCH||'main'
        })
      });

      if(!gh.ok) {
        const err = await gh.text();
        return response({error:'GitHub error: '+err.slice(0,300)},gh.status);
      }

      return response({ok:true,file:filename});
    } catch(e) {
      return response({error:'Publishing error: '+e.message},500);
    }
  }

  return new Response('Not Found',{status:404});
}
};
