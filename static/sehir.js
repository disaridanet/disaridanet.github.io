/* Dışarıda — şehir seçimi. İstanbul mevcut adresleri ve depolama anahtarlarını korur. */
(() => {
'use strict';
const KEY = 'radar.sehir';
const CITIES = {
  istanbul:{id:'istanbul', name:'İstanbul', locative:"İstanbul'da", center:[28.98,41.08], zoom:8.6,
    bounds:[[28.0,40.80],[29.95,41.60]], viewbox:'27.95,41.60,29.95,40.80', hasSides:true,
    title:'Dışarıda — Şehirde ne var?', note:'39 ilçe · Anadolu ve Avrupa'},
  bursa:{id:'bursa', name:'Bursa', locative:"Bursa'da", center:[29.03,40.205], zoom:10.2,
    bounds:[[28.05,39.55],[29.95,40.80]], viewbox:'28.05,40.80,29.95,39.55', hasSides:false,
    title:"Dışarıda — Bursa'da ne var?", note:'17 ilçe · çocuk ve aile etkinlikleri'}
};
const valid = c => typeof c === 'string' && Object.prototype.hasOwnProperty.call(CITIES, c);
const q = new URLSearchParams(location.search);
const standalone = !!(document.body && document.body.classList.contains('ucr-page'));
let saved = null;
try {
  const v = localStorage.getItem(KEY);
  if (v) { try { saved = JSON.parse(v); } catch(_) { saved = v; } }
} catch(_){}
if (!valid(saved)) saved = null;

const urlCity = (q.get('sehir') || '').toLowerCase();
let id, pending = false;
if (valid(urlCity)) id = urlCity;
else if (q.has('e') || q.get('plan') === '1') id = 'istanbul';
else if (saved) id = saved;
else { id = 'istanbul'; pending = !standalone; }

const cfg = CITIES[id];
function save(c){ try { localStorage.setItem(KEY, JSON.stringify(c)); } catch(_){} }
function key(k){ return id === 'istanbul' ? k : id + '.' + k; }
function api(path){
  if (id === 'istanbul') return path;
  return path + (path.includes('?') ? '&' : '?') + 'city=' + encodeURIComponent(id);
}
function eventUrl(k, city){
  const c = city || id;
  return (c !== 'istanbul' ? 'sehir=' + encodeURIComponent(c) + '&' : '') + 'e=' + encodeURIComponent(k);
}
function choose(c){
  if (!valid(c)) return;
  save(c);
  if (pending && c === id) {
    pending = false;
    document.getElementById('sehir-dlg')?.remove();
    document.documentElement.classList.remove('sehir-bekliyor');
    document.dispatchEvent(new CustomEvent('disarida:sehir', {detail:{city:c}}));
    return;
  }
  if (!pending && c === id) return;
  const u = new URL(standalone ? '/' : location.pathname, location.origin);
  u.searchParams.set('sehir', c);
  location.assign(u.pathname + u.search);
}
function init(){
  document.documentElement.dataset.sehir = id;
  if (!standalone) {
    document.title = cfg.title;
    const map = document.getElementById('map');
    if (map) map.setAttribute('aria-label', 'Dışarıda — ' + cfg.name + ' etkinlik ve yer haritası');
  }
  const bar = document.getElementById('sehir-secici');
  if (bar) {
    Object.values(CITIES).forEach(c => {
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.sehir = c.id; b.textContent = c.name;
      b.setAttribute('aria-pressed', String(c.id === id));
      b.addEventListener('click', () => choose(c.id));
      bar.appendChild(b);
    });
  }
  if (bar && !standalone) {
    const panel = document.querySelector('#panel .panel-inner');
    const anchor = document.createComment('şehir seçici');
    bar.parentNode.insertBefore(anchor, bar);
    const desktop = window.matchMedia('(min-width:901px)');
    const place = () => {
      if (desktop.matches && panel) panel.insertBefore(bar, panel.firstChild);
      else anchor.parentNode.insertBefore(bar, anchor.nextSibling);
    };
    place();
    desktop.addEventListener('change', place);
  }
  if (!pending) return;
  document.documentElement.classList.add('sehir-bekliyor');
  const d = document.createElement('div');
  d.id = 'sehir-dlg';
  const ist = '<path d="M0 48h120M8 56h30m12 0h25m12 0h25M18 43V20h8v23m-8-23 4-9 4 9M88 43V16h8v27m-8-27 4-9 4 9M26 24c20 22 42 22 62-4M26 36c20 14 42 14 62-10M40 33v10m14-7v7m14-9v9m14-14v14"/>';
  const bur = '<path d="M0 57h120M4 43l25-27 16 16 22-27 25 29 12-12 16 18M23 24l6-8 6 6m23-8 9-9 9 10M43 53V39h34v14M40 39h40M47 39c0-15 26-15 26 0M60 22v5"/>';
  d.innerHTML = '<div class="sehir-kart" role="dialog" aria-modal="true" aria-labelledby="sehir-baslik" aria-describedby="sehir-aciklama">' +
    '<div class="sehir-marka">DIŞARIDA</div><h2 id="sehir-baslik">Hangi şehirdesiniz?</h2>' +
    '<p id="sehir-aciklama">Çocuklar ve aileler için yaklaşan etkinlikleri görmek istediğiniz şehri seçin.</p>' +
    '<div class="sehir-secenekler">' + Object.values(CITIES).map(c =>
      '<button type="button" class="sehir-secenek sehir-' + c.id + '" data-sehir="' + c.id + '"><svg viewBox="0 0 120 64" aria-hidden="true">' +
      (c.id === 'istanbul' ? ist : bur) + '</svg><strong>' + c.name + '</strong><span>' + c.note + '</span></button>').join('') +
    '</div><small>Seçiminiz bu tarayıcıda saklanır. Üstteki şehir seçiciden istediğiniz zaman değiştirebilirsiniz.</small></div>';
  document.body.appendChild(d);
  const bs = [...d.querySelectorAll('[data-sehir]')];
  bs.forEach(b => b.addEventListener('click', () => choose(b.dataset.sehir)));
  d.addEventListener('keydown', ev => {
    if (ev.key === 'Tab') {
      const i = bs.indexOf(document.activeElement);
      ev.preventDefault();
      bs[(i + (ev.shiftKey ? bs.length - 1 : 1)) % bs.length].focus();
    }
    ev.stopPropagation();
  });
  setTimeout(() => bs[0].focus(), 30);
}
window.DisaridaSehir = {
  id, cfg, cities:CITIES, key, api, eventUrl,
  get pending(){ return pending; }
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
})();
