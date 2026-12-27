import './style.css'
import {paints,accents} from '../contracts'

const dict = {
  game:['بازی','Game'],car:['خودرو','Car'],studio:['استودیو','Studio'],lite:['حالت سبک','Lite mode'],
  play:['شروع بازی','Play now'],drag:['برای چرخش بکشید','Drag to rotate'],noGL:['نمای ثابت • WebGL 2 در دسترس نیست','Static view • WebGL 2 unavailable'],
  prev:['قبلی','Previous'],next:['بعدی','Next']
}
const copy = [
  ['هفت رقیب، سه دور و یک خط پایان. با خودروی فرمولی AP27 روی پیست رقابت کنید.','Seven rivals. Three laps. One finish line. Take the wheel of the AP27 and race in your browser.'],
  ['چهار طرح بدنه را از هر زاویه ببینید. در بازی از نمای کابین، تعقیب، بالای کابین یا دماغه برانید.','Explore four liveries from every angle. Drive in chase, cockpit, T-cam or nose view.'],
  ['پاینده ریسینگ، استودیوی مستقل سازندهٔ جنسیس ۲۰۲۷، مسابقهٔ فرمولی را برای موبایل و رایانه در مرورگر ساخته است.','PAYENDA RACING is the independent studio behind Genesis 2027. We build browser racing for phones and desktops.']
]
const entries = [['GENESIS','2027','ARCADE RACING'],['AP27','FORMULA','CAR SHOWCASE'],['PAYENDA','RACING','THE STUDIO']]
const names = [['مشکی طلایی','Black gold'],['آبی الکتریکی','Electric blue'],['قرمز مسابقه‌ای','Race red'],['فیروزه‌ای','Turquoise']]
const routes=['genesis','ap27','racing']
const $ = <T extends HTMLElement=HTMLElement>(key:string)=>document.querySelector<T>(key)!
const storage = {
  get(k:string){try{return localStorage.getItem(k)}catch{return null}},
  set(k:string,v:string){try{localStorage.setItem(k,v)}catch{/* private mode */}}
}
let lang = storage.get('site-lang')==='en'?1:0
let lite = storage.get('site-lite')==='1'
let color = 2, page = 0
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let scene:ReturnType<typeof import('./scene').mount>|undefined
const buttons = paints.map((paint,i)=>{
  const b=document.createElement('button')
  b.style.setProperty('--base',paint)
  b.style.setProperty('--trim',accents[i])
  b.onclick=()=>{color=i; refresh()}
  $('#colors').append(b)
  return b
})
function refresh() {
  document.documentElement.lang=lang?'en':'fa'
  document.querySelectorAll<HTMLElement>('[data-t]').forEach(el=>el.textContent=dict[el.dataset.t as keyof typeof dict][lang])
  $('#lang').textContent=lang?'فا':'EN'
  $('#lite').setAttribute('aria-pressed',String(lite))
  $('nav').dir=$('p').dir=lang?'ltr':'rtl'
  $('#prev').ariaLabel=dict.prev[lang]
  $('#next').ariaLabel=dict.next[lang]
  const [a,b,title]=entries[page]
  $('h1').innerHTML=a+'<span>'+b+'</span>'
  $('.kicker').textContent=title
  $('p').textContent=copy[page][lang]
  $('.facts').textContent=page===1?'04 LIVERIES   /   04 CAMERAS':''
  $('#paint').textContent=names[color][lang]
  $('#number').textContent='0'+(page+1)
  $('.bar i').style.transform='translateX('+page*100+'%)'
  document.querySelectorAll('nav a').forEach((el,i)=>i===page?el.setAttribute('aria-current','page'):el.removeAttribute('aria-current'))
  buttons.forEach((el,i)=>{
    el.ariaLabel=names[i][lang]
    el.setAttribute('aria-pressed',String(i===color))
  })
  scene?.set(page,color,lite)
}
function navigate(){
  page=Math.max(0,routes.indexOf(location.hash.slice(1)))
  refresh()
  if(!reduced.matches) $('#story').animate([{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'none'}],{duration:420})
}
$('#prev').onclick=()=>location.hash=routes[(page+2)%3]
$('#next').onclick=()=>location.hash=routes[(page+1)%3]
$('#lang').onclick=()=>{lang=1-lang;storage.set('site-lang',lang?'en':'fa');refresh()}
$('#lite').onclick=()=>{lite=!lite;storage.set('site-lite',lite?'1':'0');refresh()}
addEventListener('hashchange',navigate)
navigate()
const progress=$<HTMLProgressElement>('progress')
progress.value=1
const canvas=$<HTMLCanvasElement>('canvas')
function flat(){
  document.body.classList.add('flat')
  $('#fallback').hidden=false
  $('#lite').hidden=true
  $('#load').hidden=true
}
canvas.addEventListener('webglcontextlost',flat)
canvas.addEventListener('webglcontextrestored',()=>location.reload())
import('./scene').then(({mount})=>{
  progress.value=2
  scene=mount(canvas,reduced)
  refresh()
  progress.value=3
  $('#load').hidden=true
}).catch(error=>{console.warn(error);flat()})
addEventListener('pagehide',e=>{if(!e.persisted)scene?.dispose()})
