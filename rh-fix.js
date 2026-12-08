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
