const input = document.getElementById('doc-search');
const box = document.getElementById('search-results');
let docs = [];
if (input) {
  fetch('/doc/search-index.json').then(r => r.json()).then(d => { docs = d; }).catch(() => {});
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    if (!q) { box.style.display = 'none'; box.innerHTML = ''; return; }
    const hits = docs.filter(d => ((d.title + ' ' + d.keywords + ' ' + d.summary).toLowerCase().includes(q))).slice(0, 10);
    box.innerHTML = hits.map(h => '<a href="' + h.url + '"><strong>' + h.title + '</strong><span>' + h.summary + '</span></a>').join('');
    box.style.display = hits.length ? 'block' : 'none';
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.search-box')) box.style.display = 'none'; });
}