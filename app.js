const form = document.querySelector('form');
const statusLine = document.querySelector('#status');
const list = document.querySelector('section');
const check = document.querySelector('#check');
async function run(q) {
  if(check.disabled) return;
  check.disabled = form.querySelector('button').disabled = true;
  list.replaceChildren();
  statusLine.textContent = q ? 'Searching Google…' : 'Checking google.com…';
  try {
    const response = await fetch('/google?q='+encodeURIComponent(q));
    if(!response.ok) throw Error(String(response.status));
    const data = await response.json();
    if(data.preview) {
      const preview = new Image();
      preview.src = 'data:image/jpeg;base64,'+data.preview;
      preview.alt = 'Read-only view returned by Google';
      list.append(preview);
      statusLine.textContent = q ? 'No result links found. Read-only Google response. ' : 'Google homepage · Read-only preview';
      if(q) {
        const direct = document.createElement('a');
        direct.href = 'https://www.google.com/search?q='+encodeURIComponent(q);
        direct.textContent = 'Search directly on Google';
        statusLine.append(direct);
      }
      return;
    }
    statusLine.textContent = 'Results for “'+q+'” · Links open directly';
    for(const item of data.results) {
      const row = document.createElement('article');
      const link = document.createElement('a');
      link.href = item.href;
      link.textContent = item.title;
      row.append(new URL(item.href).hostname,link);
      list.append(row);
    }
  } catch(error) {
    statusLine.textContent = error.message==='429' ? 'Proxy busy. Try again shortly.' :
      'Couldn’t load '+(q?'results':'Google')+'. Google may require verification. ';
    if(q && error.message!=='429'){
      const link = document.createElement('a');
      link.href = 'https://www.google.com/search?q='+encodeURIComponent(q);
      link.textContent = 'Search directly on Google';
      statusLine.append(link);
    }
  } finally { check.disabled = form.querySelector('button').disabled = false; }
}
check.onclick = () => run('');
form.onsubmit = event => {
  event.preventDefault();
  const q = form.querySelector('input').value.trim();
  if(q) run(q);
};
