const files = {
  "/": "<!doctype html>\n<html lang=\"en\">\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<title>Relay · Google Search</title>\n<link rel=\"stylesheet\" href=\"/style.css\">\n<script defer src=\"/app.js\"></script>\n<header><strong><i>↗</i> Relay</strong><button id=\"check\">Open Google</button></header>\n<main>\n<small>GOOGLE SEARCH &nbsp; / &nbsp; PROXY</small>\n<h1>Search the web<span>.</span></h1>\n<form role=\"search\">\n<input type=\"search\" aria-label=\"Search Google\" maxlength=\"300\" required placeholder=\"Enter a search term\" autofocus>\n<button aria-label=\"Submit search\">→</button>\n</form>\n<p id=\"status\" role=\"status\">Search through Relay. If web results are unavailable, Relay tries Google News. Links open directly.</p>\n<section aria-label=\"Search results\"></section>\n</main>\n</html>\n",
  "/style.css": "*{box-sizing:border-box}\nbody{background:#f5f6f1;color:#132e29;font:16px system-ui;margin:0}\nheader,strong,form{display:flex;align-items:center;justify-content:space-between}\nheader{padding:26px 5vw}\nstrong{font-size:23px;letter-spacing:-1px;gap:10px}\ni,form button{background:#134e42;color:#caff73;border-radius:50%;font:28px/1 system-ui;text-align:center;padding:6px;width:42px;height:42px}\nbutton{cursor:pointer;border:none;background:none;color:inherit;font:inherit}\n#check{font-size:14px;border:1px solid #bccbc4;border-radius:24px;padding:10px 16px}\nbutton:hover{background:#d4f698;color:#132e29}\nmain{width:min(90%,710px);margin:21vh auto 60px}\nmain:has(article){margin-top:6vh}\nsmall{font:600 12px monospace;letter-spacing:2px;color:#426a5d}\nh1{font-size:clamp(34px,8vw,78px);letter-spacing:-.067em;margin:14px 0 30px;line-height:1.1}\nspan{color:#66a049}\nform{background:white;padding:10px 10px 10px 22px;border:1px solid #c9d4cf;border-radius:35px;box-shadow:0 10px 30px #12382c0a}\nform:focus-within{outline:2px solid #48836c}\ninput{flex:1;min-width:0;border:none;outline:none;font:18px system-ui;color:inherit}\np{font-size:14px;color:#49635c;line-height:1.6}\narticle{border-top:1px solid #c9d4cf;padding:18px 0;overflow-wrap:anywhere}\na{color:#125849}article a{display:block;font-size:20px;text-decoration:none;margin-top:6px}\na:hover{text-decoration:underline}\nimg{width:100%;border-radius:12px}\n",
  "/app.js": "const form = document.querySelector('form');\nconst statusLine = document.querySelector('#status');\nconst list = document.querySelector('section');\nconst check = document.querySelector('#check');\nasync function run(q) {\n  if(check.disabled) return;\n  check.disabled = form.querySelector('button').disabled = true;\n  list.replaceChildren();\n  statusLine.textContent = q ? 'Searching Google…' : 'Checking google.com…';\n  if(q){\n    const direct=document.createElement('a');\n    direct.href='https://www.google.com/search?q='+encodeURIComponent(q);\n    direct.textContent='Search directly on Google';\n    statusLine.append(' ',direct);\n  }\n  try {\n    const response = await fetch('/google?q='+encodeURIComponent(q));\n    if(!response.ok) throw Error(String(response.status));\n    const data = await response.json();\n    if(!q) {\n      statusLine.textContent='Relay reached the Google homepage. Enter a search above.';\n      return;\n    }\n    statusLine.textContent=(data.news?'Web results unavailable. Google News for “':'Google results for “')+q+'”';\n    if(data.news) {\n      const direct=document.createElement('a');\n      direct.href='https://www.google.com/search?q='+encodeURIComponent(q);\n      direct.textContent='Open web search directly';\n      statusLine.append(' · ',direct);\n    }\n    for(const item of data.results) {\n      const row = document.createElement('article');\n      const link = document.createElement('a');\n      link.href = item.href;\n      link.textContent = item.title;\n      row.append(new URL(item.href).hostname,link);\n      list.append(row);\n    }\n  } catch(error) {\n    statusLine.textContent = error.message==='429' ? 'Proxy busy. Try again shortly.' :\n      'Couldn’t load '+(q?'results':'Google')+'. Google may require verification. ';\n    if(q && error.message!=='429'){\n      const link = document.createElement('a');\n      link.href = 'https://www.google.com/search?q='+encodeURIComponent(q);\n      link.textContent = 'Search directly on Google';\n      statusLine.append(link);\n    }\n  } finally { check.disabled = form.querySelector('button').disabled = false; }\n}\ncheck.onclick = () => location.assign('https://www.google.com/');\nform.onsubmit = event => {\n  event.preventDefault();\n  const q = form.querySelector('input').value.trim();\n  if(q) run(q);\n};\n"
};
const headers={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; frame-ancestors 'none'; base-uri 'none'"};
function plain(s) {
  return s.replace(/<[^>]*>/g,'').replace(/&(?:amp|lt|gt|quot|apos|#39|#x27);/g,x=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'",'&#39;':"'",'&#x27;':"'"}[x])).trim();
}
async function google(url,hops=0){
  const r=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(10000),headers:{'Accept-Language':'en-US,en;q=0.9'}});
  if(r.status>=300&&r.status<400&&r.headers.has('location')){
    const next=new URL(r.headers.get('location'),url);
    console.log('Redirect',next.hostname,next.pathname.slice(0,30));
    if(hops<2&&next.origin===new URL(url).origin&&['/','/search','/rss/search'].includes(next.pathname))return google(next.href,hops+1);
  }
  console.log('Upstream',new URL(url).hostname,r.status); if(!r.ok) throw Error('Unavailable');
  const body=await r.text();console.log('Response',body.length,body.includes('<item>'),body.includes('<h3'),body.includes('enablejs'));return body;
}
function extract(html,news){
  const found=new Map();
  const re=news?/<item>\s*<title>([\s\S]*?)<\/title>\s*<link>([^<]+)<\/link>/gi:/<a\b[^>]*?href="([^"]+)"[^>]*>((?:(?!<\/a>)[\s\S])*?)<\/a>/gi;
  for(const match of html.matchAll(re)){
    const title=plain(news?match[1]:match[2].match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/i)?.[1]||'');
    if(!title)continue;
    try{
      const u=new URL(plain(news?match[2]:match[1]),'https://www.google.com');
      const link=u.origin==='https://www.google.com'&&u.pathname==='/url'?new URL(u.searchParams.get('q')||u.searchParams.get('url')):u;
      if(link.protocol==='https:'&&!link.username&&!link.password)found.set(link.href,{title,href:link.href});
    }catch(e){console.log(e.name)}
    if(found.size===12)break;
  }
  return [...found.values()];
}
export default {
 async fetch(req){
  const url=new URL(req.url);
  if(req.method!=='GET')return new Response(null,{status:405});
  if(Object.hasOwn(files,url.pathname)){
    const type={'/':'text/html','/app.js':'text/javascript','/style.css':'text/css'}[url.pathname];
    return new Response(files[url.pathname],{headers:{...headers,'Content-Type':type+'; charset=utf-8'}});
  }
  if(url.pathname!=='/google')return new Response(null,{status:404});
  const q=(url.searchParams.get('q')||'').trim();
  if(q.length>300)return new Response(null,{status:400});
  try{
    if(!q){
      const home=await google('https://www.google.com/?hl=en');
      if(!/<title>Google<\/title>/i.test(home))throw Error();
      return Response.json({connected:true},{headers});
    }
    const term=encodeURIComponent(q);
    let results=extract(await google('https://www.google.com/search?hl=en&q='+term).catch(e=>{console.log(e.name);return ''}),false);
    const news=!results.length;
    if(news)results=extract(await google('https://news.google.com/rss/search?hl=en-US&gl=US&ceid=US:en&q='+term),true);
    if(results.length)return Response.json({news,results},{headers});
  }catch(e){console.log(e.name)}
  return Response.json({error:'No results available'},{status:502,headers});
 }
};
