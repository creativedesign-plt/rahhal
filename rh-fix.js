(function(){
var URL='https://script.google.com/macros/s/AKfycbyWG4nhiIzzcBdxTbSqIWN_k8WmJ1lWFuuy3QxJqYZuJCYegR5KWvlk5Ni-sZSFvLrOGg/exec';
var VCL={ar:'زائر',en:'visitors',fr:'visiteurs'};
function lang(){return (document.documentElement.lang||'ar').slice(0,2)}
function lab(){var s=document.querySelector('.rh-vc .rh-vcl');if(s)s.textContent=VCL[lang()]||VCL.ar}
function show(n){
 n=Number(n);if(!n||isNaN(n))return;
 var band=document.querySelector('.band');if(!band)return;
 var c=document.querySelector('.rh-vc');
 if(!c){c=document.createElement('div');c.className='c rh-vc';var b=document.createElement('b');b.className='rh-vcn';var sp=document.createElement('span');sp.className='rh-vcl';c.appendChild(b);c.appendChild(sp);band.appendChild(c)}
 c.querySelector('.rh-vcn').textContent=n.toLocaleString('en-US');lab();
}
function run(){
 var counted=false;try{counted=sessionStorage.getItem('rh-vc')==='1'}catch(e){}
 var cb='rhvc'+Date.now();
 window[cb]=function(n){try{sessionStorage.setItem('rh-vc','1')}catch(e){}show(n);try{delete window[cb]}catch(e){window[cb]=null}};
 var s=document.createElement('script');s.async=true;
 s.src=URL+'?p='+(counted?'vcget':'vcbump')+'&cb='+cb;
 s.onerror=function(){};
 document.head.appendChild(s);
}
function go(){if(!document.querySelector('.band'))return;run();try{new MutationObserver(lab).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})}catch(e){}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();

/* Sharper photos: Drive images built by scripts (gems, search results) get a
   responsive srcset before they load, like the static ones in the HTML. */
(function(){
var RE=/^(https:\/\/lh3\.googleusercontent\.com\/d\/[A-Za-z0-9_-]+)=w\d+-rw$/;
function up(img){
 if(img.hasAttribute('srcset'))return;
 var m=RE.exec(img.getAttribute('src')||'');if(!m)return;
 img.setAttribute('srcset',[480,800,1200,1600].map(function(w){return m[1]+'=w'+w+'-rw '+w+'w'}).join(', '));
 img.setAttribute('sizes','(max-width: 700px) 100vw, 50vw');
}
function scan(root){if(root.tagName==='IMG')up(root);if(root.querySelectorAll)root.querySelectorAll('img').forEach(up)}
/* tell the browser each photo's real on-screen width, so it never picks a smaller file than needed */
function fit(){document.querySelectorAll('img[srcset*="lh3.googleusercontent"]').forEach(function(i){var w=Math.ceil(i.getBoundingClientRect().width);if(w>0&&i.sizes!==w+'px')i.sizes=w+'px'})}
var ft;function fitSoon(){clearTimeout(ft);ft=setTimeout(fit,150)}
window.addEventListener('load',fit);window.addEventListener('resize',fitSoon);
function go(){scan(document.body);try{new MutationObserver(function(ms){ms.forEach(function(m){m.addedNodes.forEach(scan)});fitSoon()}).observe(document.body,{childList:true,subtree:true})}catch(e){}}
if(document.body)go();else document.addEventListener('DOMContentLoaded',go);
})();

/* Installable app + fast repeat visits (only over https / localhost). */
if('serviceWorker' in navigator&&/^https:|^http:\/\/localhost/.test(location.href)){
 window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})});
}

/* Sources & image rights button: labelled, closed by default, opens a tidy panel. */
(function(){
var T={ar:{btn:'المصادر وحقوق الصور',Photos:'الصور',Maps:'الخرائط',Videos:'الفيديو',more:'كل المصادر ومراجع المعلومات ←'},
       en:{btn:'Sources & image rights',Photos:'Photos',Maps:'Maps',Videos:'Videos',more:'All sources and references →'},
       fr:{btn:'Sources et droits des images',Photos:'Photos',Maps:'Cartes',Videos:'Vidéos',more:'Toutes les sources →'}};
function t(){var l=(document.documentElement.lang||'ar').slice(0,2);return T[l]||T.ar}
function go(){
 var box=document.querySelector('.rh-cr'),b=box&&box.querySelector('button'),p=box&&box.querySelector('.rh-crl');
 if(!b||!p)return;
 p.hidden=true;b.setAttribute('aria-expanded','false');
 if(!p.id)p.id='rh-crl';b.setAttribute('aria-controls',p.id);
 var lab=document.createElement('span');lab.className='rh-crt';b.appendChild(lab);
 var car=document.createElement('span');car.className='rh-crc';car.setAttribute('aria-hidden','true');car.textContent='‹';b.appendChild(car);
 var heads=[].slice.call(p.querySelectorAll('b'));heads.forEach(function(h){h.setAttribute('data-k',/Map/i.test(h.textContent)?'Maps':/Vid/i.test(h.textContent)?'Videos':'Photos')});
 [].forEach.call(p.querySelectorAll('li'),function(li){var n=li.querySelector('bdi');n=n&&n.previousSibling;if(n&&n.nodeType===3)n.nodeValue=n.nodeValue.replace(/\s*·\s*$/,' ')});
 var more=document.createElement('a');more.className='rh-crmore';
 var onIndex=!!document.getElementById('sources');more.href=onIndex?'#sources':'index.html#sources';p.appendChild(more);
 function paint(){var x=t();lab.textContent=x.btn;b.setAttribute('aria-label',x.btn);more.textContent=x.more;heads.forEach(function(h){h.textContent=x[h.getAttribute('data-k')]})}
 paint();try{new MutationObserver(function(){setTimeout(paint,0)}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})}catch(e){}
 function set(o){p.hidden=!o;b.setAttribute('aria-expanded',o?'true':'false');paint()}
 b.onclick=function(e){e.stopPropagation();set(p.hidden)};
 document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!p.hidden){set(false);b.focus()}});
 document.addEventListener('click',function(e){if(!p.hidden&&!box.contains(e.target))set(false)});
 more.addEventListener('click',function(){var d=document.querySelector('#sources details');if(d)d.open=true});
 if(location.hash==='#sources'){var d=document.querySelector('#sources details');if(d)d.open=true}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();



/* Collapsible "Sources" section with a side arrow (closed by default). */
(function(){
function go(){var s=document.getElementById('sources');if(!s||s.dataset.fold)return;s.dataset.fold=1;
 var h=s.querySelector('h2'),g=s.querySelector('.src-grid');if(!h||!g)return;
 var b=document.createElement('button');b.type='button';b.className='rh-srcbtn';b.setAttribute('aria-expanded','false');
 h.parentNode.insertBefore(b,h);b.appendChild(h);var ar=document.createElement('span');ar.className='rh-srcarr';ar.setAttribute('aria-hidden','true');b.appendChild(ar);
 g.hidden=true;function set(o){g.hidden=!o;b.setAttribute('aria-expanded',o?'true':'false')}
 b.onclick=function(){set(g.hidden)};
 if(location.hash==='#sources')set(true);
 document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href$="#sources"]');if(a)set(true)});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();

/* Instant navigation: prefetch inner pages on hover/touch and when their links come into view. */
(function(){
var done={};function pf(u){if(!u||done[u])return;done[u]=1;var l=document.createElement('link');l.rel='prefetch';l.href=u;document.head.appendChild(l)}
function ok(a){if(!a||!a.href)return null;try{var u=new URL(a.href,location.href);if(u.origin!==location.origin||!/\.html$/.test(u.pathname)||u.pathname===location.pathname)return null;return u.href.split('#')[0]}catch(e){return null}}
['mouseover','touchstart','focusin'].forEach(function(t){document.addEventListener(t,function(e){var a=e.target.closest&&e.target.closest('a');var u=ok(a);if(u)pf(u)},{passive:true,capture:true})});
function vis(){if(!('IntersectionObserver' in window))return;var io=new IntersectionObserver(function(es){es.forEach(function(x){if(x.isIntersecting){var u=ok(x.target);if(u)pf(u);io.unobserve(x.target)}})},{rootMargin:'200px'});
 [].forEach.call(document.querySelectorAll('a[href$=".html"],a[href*=".html#"]'),function(a){io.observe(a)})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',vis);else vis();
})();
