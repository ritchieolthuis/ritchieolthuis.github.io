/* De Bijbel Online: Verkennen / Explore.
   Paneel in de lezer (Meer-menu > Verkennen). Twee tabs, zoals bible.com:
   - Verkennen: zoek verzen in dit hoofdstuk, dit boek, de hele Bijbel of een testament (actieve vertaling).
   - Aantekeningen: zoek in en blader door je eigen aantekeningen (alleen ingelogd).
   Alleen bijbeltekst en eigen aantekeningen, geen uitleg. Tekst komt uit window.__onkOv (bible.js).
   Bron en notities: Website-rules.md en CLAUDE.md, sectie "Verkennen". */
(function(){
"use strict";
if(window.__onkVerken)return;window.__onkVerken=1;
var D=document,W=window;
function $(s,r){return(r||D).querySelector(s)}
function en(){try{if(W.__onkLocale)return W.__onkLocale==="en";var l=D.documentElement.lang;if(l==="en"||l==="nl")return l==="en";return localStorage.getItem("bible-locale")==="en"}catch(e){return false}}
function T(a,b){return en()?b:a}
function esc(x){return String(x).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
var IC={
 search:'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
 x:'<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
 down:'<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>',
 go:'<svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>',
 chk:'<svg viewBox="0 0 24 24"><path d="m5 12 4 4 10-10"/></svg>'};

/* ---------- gegevens ---------- */
function OV(){return W.__onkOv||null}
var IDX=null,SLUG=null,NAMES={},BC={};
function slug(n){return String(n).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")}
function bidx(code){if(!IDX){IDX={};((OV()||{}).sv||[]).forEach(function(b,i){IDX[b.code]=i})}return IDX[code]==null?-1:IDX[code]}
function bname(code){var ov=OV();if(!ov)return code;var k=en()?"kjv":"sv",m=NAMES[k];if(!m){m=NAMES[k]={};(ov[k]||[]).forEach(function(b){m[b.code]=b.name})}return m[code]||code}
/* Eén teken wordt één teken: kleine letters zonder accenten, al het andere wordt een spatie. Zo kloppen posities voor markeren. */
function al(s){var o="",i,c,d;for(i=0;i<s.length;i++){c=s.charAt(i).toLowerCase();d=c.normalize?c.normalize("NFD").charAt(0):c;o+=/[a-z0-9]/.test(d)?d:" "}return o}
function tokens(q){return al(q).split(" ").filter(function(x){return x})}
function bookRows(ver,code){
 var k=ver+":"+code,r=BC[k];if(r)return r;var ov=OV(),b=null;
 ((ov&&ov[ver])||[]).some(function(x){if(x.code===code){b=x;return true}return false});
 r=[];if(b)b.chapters.forEach(function(ch,ci){(ch.v||[]).forEach(function(t,vi){t=String(t).replace(/[\[\]]/g,"");r.push({c:ci+1,v:vi+1,t:t,n:" "+al(t).replace(/ +/g," ")+" "})})});
 return BC[k]=r}
function verseText(ver,code,c,v){var rows=bookRows(ver,code),i;for(i=0;i<rows.length;i++)if(rows[i].c===c&&rows[i].v===v)return rows[i].t;return""}

/* ---------- waar is de lezer ---------- */
function ctx(){
 var ov=OV();if(!ov)return null;var bk=ov.sv,code="",ch=0,m,i,sp=new URLSearchParams(location.search),ref=sp.get("ref");
 var cv=0;if(ref&&(m=/^([A-Z0-9]{3})\.(\d+)(?:\.(\d+))?/.exec(ref))&&bidx(m[1])>-1){code=m[1];ch=+m[2];cv=+m[3]||0}
 if(!code){var seg=location.pathname.split("/").filter(Boolean),n=0;if(seg.length&&/^\d+$/.test(seg[seg.length-1]))n=+seg.pop();var sl=seg[seg.length-1]||"";
  if(!SLUG){SLUG={};bk.forEach(function(b){SLUG[slug(b.name)]=b.code})}
  if(SLUG[sl]){code=SLUG[sl];ch=n||0;var sg=location.pathname.split("/").filter(Boolean);if(sg.length&&/^\d+/.test(sg[sg.length-1])&&sg.length>2)cv=parseInt(sg[sg.length-1],10)||0}}
 var ver=null,b=$(".library-scroll>div:nth-child(2)>button"),t=b?(b.textContent||"").trim().toUpperCase().replace(/\s/g,""):"",map={SV:"sv",HSV:"hsv",NBG:"nbg51",NBG51:"nbg51",KJV:"kjv"};
 if(map[t])ver=map[t];
 if(!ver){var v=sp.get("v");if(v&&ov[v.toLowerCase()])ver=v.toLowerCase()}
 if(!ver){try{var d=localStorage.getItem("bible-default-version");if(d&&ov[d.toLowerCase()])ver=d.toLowerCase()}catch(e){}}
 if(!ver)ver=en()?"kjv":"sv";
 return{code:code,ch:ch,ver:ver,v:cv}}
function narrow(){try{return W.matchMedia("(max-width:767px),(max-height:500px) and (pointer:coarse)").matches}catch(e){return false}}
function signed(){try{var raw=localStorage.getItem("bible-auth-v1")||localStorage.getItem("sb-vodswfyhlwvhhkqewtap-auth-token");if(!raw)return false;var s=JSON.parse(raw);return !!(s&&s.user&&s.access_token)}catch(e){return false}}

/* ---------- toestand ---------- */
var S={open:false,tab:"e",q:"",nq:"",scope:"",scopeSet:false,sort:"",sortSet:false,nscope:"",nscopeSet:false,shown:50,pop:null,res:[],busy:false,notes:null,nstate:"idle",topics:null,tkey:"",tpick:null,tbusy:false,sig:""};
var el=null,sc=null,inp=null,tick=null,rid=0,timer=0;
function scopesFor(cx){var a=[];if(cx&&cx.code&&cx.ch)a.push("chapter");if(cx&&cx.code)a.push("book");a.push("all","ot","nt");return a}
function scopeLabel(s,cx,long){
 var nm=cx&&cx.code?bname(cx.code):"";
 if(s==="chapter")return long?T("Dit hoofdstuk","This chapter"):nm+" "+cx.ch;
 if(s==="book")return long?T("Dit boek","This book"):nm;
 if(s==="all")return T("Hele Bijbel","Whole Bible");
 if(s==="ot")return T("Oude Testament","Old Testament");
 return T("Nieuwe Testament","New Testament")}
function scopeSub(s,cx){return(s==="chapter"&&cx&&cx.code)?bname(cx.code)+" "+cx.ch:(s==="book"&&cx&&cx.code)?bname(cx.code):""}
function fixScopes(){
 var cx=ctx(),ok=scopesFor(cx);
 if(!S.scopeSet||ok.indexOf(S.scope)<0)S.scope=ok[0];
 var nok=["chapter","book","all"].filter(function(x){return x==="all"||(cx&&cx.code&&(x==="book"||cx.ch))});
 if(!S.nscopeSet||nok.indexOf(S.nscope)<0)S.nscope=nok[0];
 if(!S.sortSet)S.sort="order";
 return cx}

/* ---------- zoeken ---------- */
function score(n,toks,phrase){
 var s=10,i,t,p,q,cnt;
 for(i=0;i<toks.length;i++){t=toks[i];p=n.indexOf(" "+t);if(p<0)return 0;cnt=1;q=p;while((q=n.indexOf(" "+t,q+1))>-1)cnt++;s+=cnt;if(n.indexOf(" "+t+" ")>-1)s+=2}
 if(toks.length>1&&n.indexOf(" "+phrase)>-1)s+=8;
 return s-n.length/600}
function compute(){
 var ov=OV(),cx=ctx(),toks=tokens(S.q),out=[];
 if(!ov||!cx||S.q.trim().length<2||!toks.length)return out;
 var phrase=toks.join(" ");
 ov.sv.forEach(function(b,bi){
  var inS=S.scope==="all"||(S.scope==="ot"&&bi<39)||(S.scope==="nt"&&bi>=39)||((S.scope==="chapter"||S.scope==="book")&&cx.code===b.code);
  if(!inS)return;
  bookRows(cx.ver,b.code).forEach(function(r){
   if(S.scope==="chapter"&&r.c!==cx.ch)return;
   var s=score(r.n,toks,phrase);if(s>0)out.push({code:b.code,bi:bi,c:r.c,v:r.v,t:r.t,s:s})})});
  return out}
function topicSearch(q,my){
 var cx=ctx(),toks=al(q).split(" ").filter(function(w){return w.length>=2});
 if(!toks.length||en()){S.tm=[];return}
 Promise.all(ALL_SHARDS.map(fetchShard)).then(function(shards){
  if(my!==rid)return;
  var out=[];
  shards.forEach(function(sh){Object.keys(sh).forEach(function(sl){
   var it=sh[sl];if(!it||!it.n||!Array.isArray(it.r))return;
   var nm=" "+al(String(it.n))+" ",i,ok=true;
   for(i=0;i<toks.length;i++)if(nm.indexOf(" "+toks[i])<0){ok=false;break}
   if(!ok)return;
   var cnt=0;it.r.forEach(function(rf){
    if(S.scope==="chapter"){if(cx&&rf[0]===cx.code&&+rf[1]===+cx.ch)cnt++}
    else if(inScopeRef(rf[0],cx))cnt++});
   if(!cnt)return;
   out.push({slug:sl,name:String(it.n),cnt:cnt,ex:nm.trim()===toks.join(" ")?1:0})})});
  out.sort(function(a,b){if(b.ex!==a.ex)return b.ex-a.ex;if(S.sort==="az")return a.name.localeCompare(b.name,"nl",{sensitivity:"base"});if(S.sort==="za")return b.name.localeCompare(a.name,"nl",{sensitivity:"base"});return b.cnt-a.cnt||a.name.length-b.name.length});
  S.tm=out.slice(0,24);S.tmN=out.length;draw()}).catch(function(e){S.tm=[];try{console.error("ovk-onderwerpen",e&&e.message)}catch(x){}})}
function run(){
 var my=++rid;S.busy=true;S.shown=50;S.tm=[];topicSearch(S.q.trim(),my);draw();
 setTimeout(function(){if(my!==rid)return;try{S.res=compute()}catch(e){S.res=[]}S.busy=false;draw()},12)}
function hl(t,toks){
 var a=al(t),mk=[],i;
 toks.forEach(function(tk){var p=-1;while((p=a.indexOf(tk,p+1))>-1){if(p===0||a.charAt(p-1)===" "){var e=p+tk.length;while(e<a.length&&a.charAt(e)!==" ")e++;mk.push([p,e])}}});
 if(!mk.length)return esc(t);
 mk.sort(function(x,y){return x[0]-y[0]});
 var m=[mk[0]];for(i=1;i<mk.length;i++){var l=m[m.length-1];if(mk[i][0]<=l[1])l[1]=Math.max(l[1],mk[i][1]);else m.push(mk[i])}
 var o="",pos=0;m.forEach(function(r){o+=esc(t.slice(pos,r[0]))+"<mark>"+esc(t.slice(r[0],r[1]))+"</mark>";pos=r[1]});
 return o+esc(t.slice(pos))}

/* ---------- aantekeningen ---------- */
function parseRef(ref){
 var q=String(ref||"").trim().split(/[:.]/);if(q.length<2)return null;
 var code=String(q[0]||"").trim().toUpperCase(),c=+q[1];
 if(!code||bidx(code)<0||!(c>0))return null;
 if(q.length<3||!String(q[2]||"").trim())return{code:code,c:c,vs:1,ve:1,chOnly:true};
 var w=String(q[2]).split(/[-–—]/).map(function(x){return parseInt(x,10)}),a=w[0],e=w[1]||w[0];
 return a>0?{code:code,c:c,vs:a,ve:e>=a?e:a,chOnly:false}:null}
function loadNotes(){
 if(!signed()){S.notes=null;S.nstate="out";return}
 var sb=W.__onkSb;if(!sb||!sb.from){S.nstate="err";return}
 S.nstate="load";
 var waitSess=(sb.auth&&sb.auth.getSession)?Promise.resolve(sb.auth.getSession()).catch(function(){return null}):Promise.resolve(null);
 waitSess.then(function(sr){
  if(sr&&sr.data&&!sr.data.session&&!signed()){S.nstate="out";S.notes=null;draw();return}
  var p1=Promise.resolve(sb.from("bible_notes").select("id,ref,label,body,updated_at").order("updated_at",{ascending:false})).catch(function(e){return{error:e}});
  var p2=(sb.rpc?Promise.resolve(sb.rpc("onk_pg_mine_posts")):Promise.resolve({data:[]})).catch(function(e){return{error:e}});
  Promise.all([p1,p2]).then(function(res){
   var r1=res[0]||{},r2=res[1]||{},ok1=!r1.error&&Array.isArray(r1.data),ok2=!r2.error&&Array.isArray(r2.data);
   if(!ok1&&!ok2){S.nstate="err";S.notes=null;draw();return}
   var out=[];
   if(ok1){r1.data.forEach(function(x){var p=parseRef(x.ref);if(p&&String(x.body||"").trim())out.push({id:x.id,code:p.code,c:p.c,vs:p.vs,ve:p.ve,chOnly:p.chOnly,body:String(x.body||""),upd:x.updated_at||"",label:x.label||"",grp:false})})}
   if(ok2){r2.data.forEach(function(x){if(!x||!x.ref||x.parent_id)return;var p=parseRef(x.ref);if(p&&String(x.body||"").trim())out.push({id:"g-"+x.id,code:p.code,c:p.c,vs:p.vs,ve:p.ve,chOnly:p.chOnly,body:String(x.body||""),upd:x.created_at||x.updated_at||"",label:x.label||"",grp:true})})}
   out.sort(function(a,b){return(Date.parse(b.upd)||0)-(Date.parse(a.upd)||0)});
   S.notes=out;S.nstate="ok";draw()}).catch(function(){S.nstate="err";draw()})})}
function noteMatch(n,toks){
 if(!toks.length)return true;
 var a=" "+al(n.body+" "+n.label+" "+bname(n.code)+" "+n.c+":"+n.vs).replace(/ +/g," ")+" ";
 return toks.every(function(t){return a.indexOf(" "+t)>-1})}
function noteList(){
 if(!S.notes)return[];var cx=ctx(),toks=tokens(S.nq);
 var l=S.notes.filter(function(n){
  if(S.nscope==="chapter"&&!(cx&&cx.code===n.code&&cx.ch===n.c))return false;
  if(S.nscope==="book"&&!(cx&&cx.code===n.code))return false;
  return noteMatch(n,toks)});
 if(S.nscope!=="all")l.sort(function(a,b){return bidx(a.code)-bidx(b.code)||a.c-b.c||a.vs-b.vs});
 return l}
function noteHitsAll(){if(!S.notes||!S.q.trim())return 0;var toks=tokens(S.q);return S.notes.filter(function(n){return noteMatch(n,toks)}).length}

/* ---------- onderwerpen per bereik (uit site-data, gematcht op Bijbeltekst) ---------- */
var TSTOP={"de":1,"het":1,"een":1,"van":1,"der":1,"des":1,"den":1,"en":1,"of":1,"in":1,"op":1,"te":1,"om":1,"aan":1,"uit":1,"bij":1,"met":1,"voor":1,"door":1,"over":1,"naar":1,"tot":1,"onder":1,"tegen":1,"tussen":1,"als":1,"dan":1,"dat":1,"die":1,"dit":1,"wat":1,"wie":1,"hoe":1,"waar":1,"waarom":1,"wanneer":1,"maar":1,"want":1,"omdat":1,"zodat":1,"terwijl":1,"indien":1,"tenzij":1,"ook":1,"nog":1,"wel":1,"niet":1,"geen":1,"al":1,"alle":1,"elke":1,"ieder":1,"zich":1,"zijn":1,"is":1,"was":1,"waren":1,"wordt":1,"werd":1,"werden":1,"heeft":1,"hebben":1,"had":1,"hadden":1,"kan":1,"kunnen":1,"zal":1,"zullen":1,"moet":1,"moeten":1,"mag":1,"mogen":1,"zou":1,"zouden":1,"ons":1,"onze":1,"mijn":1,"jouw":1,"uw":1,"hun":1,"haar":1,"hem":1,"hen":1};
var TSUF=["heden","lijke","lijk","isch","ische","ing","ingen","en","er","es","s","e"];
var CHJ={},SHARD={},VNC={},ALL_SHARDS="0abcdefghijklmnopqrstuvwxyz".split("");
function tCwords(s){return al(s).split(" ").filter(function(w){return w.length>=3&&!TSTOP[w]})}
function tStems(w){var r=[w],i,sf;for(i=0;i<TSUF.length;i++){sf=TSUF[i];if(w.length>sf.length+3&&w.slice(-sf.length)===sf)r.push(w.slice(0,-sf.length))}return r}
function tHit(w,txt){var st=tStems(w),i;for(i=0;i<st.length;i++)if(txt.indexOf(" "+st[i])>-1)return true;return false}
function tHeadKey(nm){var hw=tCwords(String(nm).split(":")[0]);return hw.map(function(w){var st=tStems(w);return st[st.length-1]}).join(" ")}
function chVerseNorms(ver,code,chNum){
 var k=ver+":"+code+":"+chNum;if(VNC[k])return VNC[k];
 var ov=OV(),vers=[],seen={},out=[],maxV=0;
 if(!ov)return{v:[],all:" ",max:0};
 [ver,"sv","hsv","nbg51"].forEach(function(v){if(v&&v!=="kjv"&&ov[v]&&!seen[v]){seen[v]=1;vers.push(v)}});
 if(!vers.length)vers.push("sv");
 vers.forEach(function(v){
  var b=null,ch,vs;
  (ov[v]||[]).some(function(x){if(x.code===code){b=x;return true}return false});
  ch=b&&b.chapters&&b.chapters[chNum-1];vs=(ch&&ch.v)||[];
  if(vs.length>maxV)maxV=vs.length;
  vs.forEach(function(t,i){var n=" "+al(String(t).replace(/[\[\]]/g,"")).replace(/ +/g," ")+" ";out[i]=(out[i]||"")+n})});
 return VNC[k]={v:out,all:" "+out.join(" ")+" ",max:maxV}}
function matchChTopics(list,code,chNum,ver,keepAll){
 var seen={},pick=[],vn=chVerseNorms(ver,code,chNum);
 list.forEach(function(t,idx){
  var sl=String(t[0]||""),nm=String(t[1]||""),a=+t[2]||1,b=+t[3]||a;if(!nm)return;
  var k=sl+":"+a+":"+b;if(seen[k])return;seen[k]=1;
  var hw=tCwords(nm.split(":")[0]),vt=" ",j,fit=0;
  if(vn.max&&hw.length){for(j=Math.max(0,a-1);j<Math.min(vn.v.length,b);j++)vt+=vn.v[j]||"";
   for(j=0;j<hw.length;j++)if(tHit(hw[j],vt))fit++;fit=fit/hw.length}
  pick.push({slug:sl,name:nm,a:a,b:b,i:idx,fit:fit})});
 pick.sort(function(x,y){return x.a-y.a||y.fit-x.fit||x.b-y.b||x.i-y.i});
 var sn={},uniq=[];pick.forEach(function(x){if(sn[x.name])return;sn[x.name]=1;uniq.push(x)});
 if(S.sort==="az"||S.sort==="za")uniq.sort(function(x,y){var d=x.name.localeCompare(y.name,"nl",{sensitivity:"base"});return S.sort==="za"?-d:d});
 return uniq}
function fetchChJson(code){
 if(CHJ[code])return Promise.resolve(CHJ[code]);
 return fetch((W.__onkRoot||"/")+"data/topics/verk/"+code+".json").then(function(r){return r.ok?r.json().catch(function(){return{}}):{}}).then(function(j){return CHJ[code]=j||{}})}
function fetchShard(ltr){
 if(SHARD[ltr])return Promise.resolve(SHARD[ltr]);
 return fetch((W.__onkRoot||"/")+"data/topics/seo/"+ltr+".json").then(function(r){return r.ok?r.json().catch(function(){return{}}):{}}).then(function(j){return SHARD[ltr]=j||{}})}
function inScopeRef(code,cx){
 var bi=bidx(code);if(bi<0)return false;
 if(S.scope==="book")return cx&&cx.code===code;
 if(S.scope==="ot")return bi<39;
 if(S.scope==="nt")return bi>=39;
 return true}
function matchScopeTopics(shards,cx){
 var out=[],seenN={};
 shards.forEach(function(sh){
  Object.keys(sh).forEach(function(sl){
   var it=sh[sl];if(!it||!it.n||!Array.isArray(it.r))return;
   var nm=String(it.n),refs=[];
   it.r.forEach(function(rf){if(inScopeRef(rf[0],cx))refs.push(rf)});
   if(!refs.length)return;
   var bi0=999,c0=999,a0=999;
   refs.forEach(function(rf){var bi=bidx(rf[0]),c=+rf[1]||1,a=+rf[2]||1;if(bi<bi0||(bi===bi0&&(c<c0||(c===c0&&a<a0)))){bi0=bi;c0=c;a0=a}});
   out.push({slug:sl,name:nm,cnt:refs.length,sc:refs.length,bi:bi0,c:c0,a:a0})})});
 if(S.sort==="az"||S.sort==="za")out.sort(function(x,y){var d=x.name.localeCompare(y.name,"nl",{sensitivity:"base"});return S.sort==="za"?-d:d});
 else out.sort(function(x,y){return x.bi-y.bi||x.c-y.c||x.a-y.a||y.cnt-x.cnt});
 var pick=[];
 out.forEach(function(x){
  if(seenN[x.name])return;
  seenN[x.name]=1;pick.push(x)});
 return pick}
function loadTopics(cx){
 if(en()||!cx){S.topics=null;return}
 if((S.scope==="chapter"&&(!cx.code||!cx.ch))||(S.scope==="book"&&!cx.code)){S.topics=null;return}
 var key=S.scope+":"+(S.scope==="chapter"?cx.code+":"+cx.ch:S.scope==="book"?cx.code:"")+":"+cx.ver+":"+S.sort;
 if(S.tkey===key)return;S.tkey=key;S.topics=null;S.tmax=(S.scope==="chapter"||S.sort==="az"||S.sort==="za")?400:40;
 if(S.scope==="chapter"){
  fetchChJson(cx.code).then(function(j){
   if(S.tkey!==key)return;
   S.topics=matchChTopics(j[String(cx.ch)]||[],cx.code,cx.ch,cx.ver,false);draw()}).catch(function(){S.topics=[]});
  return}
 Promise.all(ALL_SHARDS.map(fetchShard)).then(function(shards){
  if(S.tkey!==key)return;
  S.topics=matchScopeTopics(shards,cx);draw()}).catch(function(){S.topics=[]})}
function sortTopicRes(rows){rows.sort(function(a,b){return a.bi-b.bi||a.c-b.c||a.v-b.v})}
function openTopic(t){
 var cx=ctx();if(!t||!cx)return;
 if(S.scope==="chapter"&&t.a){if(narrow())close();if(cx.v>0&&!(t.a<=cx.v&&cx.v<=(t.b||t.a)))goVerse(cx,t.a,t.b||t.a);else flash(cx.code,cx.ch,t.a,t.b);return}
 var sl=t.slug||slug(t.name),ltr=/^[a-z]/.test(sl)?sl.charAt(0):"0";
 S.tbusy=true;S.shown=50;S.tpick={name:t.name,slug:sl,res:[]};draw();
 fetchShard(ltr).then(function(sh){
  S.tbusy=false;if(!S.tpick||S.tpick.slug!==sl)return;
  var it=sh[sl],refs=(it&&Array.isArray(it.r))?it.r:[],words=tCwords(t.name),rows=[],seenV={};
  refs.forEach(function(rf){
   if(!inScopeRef(rf[0],cx)||rows.length>=120)return;
   var code=rf[0],bi=bidx(code),c=+rf[1]||1,a=+rf[2]||1,b=Math.min(+rf[3]||a,a+2),v;
   for(v=a;v<=b&&rows.length<120;v++){
    var vk=code+":"+c+":"+v;if(seenV[vk])continue;seenV[vk]=1;
    var txt=verseText(cx.ver,code,c,v);if(!txt)continue;
    var norm=" "+al(txt).replace(/ +/g," ")+" ",sc=10;
    words.forEach(function(w){if(tHit(w,norm))sc+=10});
    rows.push({code:code,bi:bi,c:c,v:v,t:txt,s:sc})}});
  sortTopicRes(rows);
  S.tpick={name:t.name,slug:sl,res:rows};draw()}).catch(function(){S.tbusy=false;draw()})}

/* ---------- recente zoekopdrachten ---------- */
var RK="onk-recent-verkennen";
function recent(){try{var l=JSON.parse(localStorage.getItem(RK)||"[]");return Array.isArray(l)?l.filter(function(x){return typeof x==="string"}).slice(0,6):[]}catch(e){return[]}}
function saveRecent(q){q=String(q||"").trim();if(q.length<2)return;try{var l=recent().filter(function(x){return x.toLowerCase()!==q.toLowerCase()});l.unshift(q);localStorage.setItem(RK,JSON.stringify(l.slice(0,6)))}catch(e){}}

/* ---------- vers openen en markeren in de lezer ---------- */
function rules(code,c,v,ve){
 var bi=bidx(code),sec=$("section[data-onk-sec]")?'section[data-onk-sec="'+bi+":"+c+'"] ':"",r=[],n;
 for(n=v;n<=Math.min(ve||v,v+60);n++){r.push(sec+'.onk-read-text [data-v="'+n+'"]:not(sup):not(button)');r.push(sec+'.bible-verse-flow [data-pv="'+n+'"]')}
 return r}
function present(code,c,v){var r=rules(code,c,v,v);return !!($(r[0])||$(r[1]))}
function flash(code,c,v,ve){
 var st=$("#ovk-hl");if(!st){st=D.createElement("style");st.id="ovk-hl";D.head.appendChild(st)}
 var r=rules(code,c,v,ve);st.textContent=r.join(",")+"{background:rgba(255,214,0,.30)!important;border-radius:.2em}";
 var e=$(r[0])||$(r[1]);if(e&&e.scrollIntoView)e.scrollIntoView({block:"center",behavior:"smooth"});
 clearTimeout(flash.t);flash.t=setTimeout(function(){st.textContent=""},4500)}
function goVerse(cx,v,ve){
 if(cx.v===v&&present(cx.code,cx.ch,v)){flash(cx.code,cx.ch,v,ve||v);return}
 W.__onkKeepUntil=Date.now()+8000;
 try{history.pushState(null,"",location.pathname+"?ref="+cx.code+"."+cx.ch+"."+v+(ve>v?"-"+ve:"")+"&v="+cx.ver)}catch(e){}
 W.dispatchEvent(new CustomEvent("openBibleVerse",{detail:{code:cx.code,chapter:cx.ch,verseStart:v,verseEnd:ve||v,version:cx.ver}}));
 S.scrV="";setTimeout(function(){syncVerse()},300);
 var n=0,me=(goVerse.id=(goVerse.id||0)+1);(function poll(){if(me!==goVerse.id)return;var c2=ctx();if(c2&&c2.code===cx.code&&c2.ch===cx.ch&&c2.v===v&&present(cx.code,cx.ch,v)){setTimeout(function(){if(me===goVerse.id)flash(cx.code,cx.ch,v,ve||v)},250);return}if(n++<40)setTimeout(poll,150)})()}
function syncVerse(){
 if(!S.open||S.tab!=="e"||S.scope!=="chapter"||S.tpick||!S.topics||S.q.trim().length>=2)return;
 var cx=ctx(),b=el&&$(".ovk-b",el);if(!cx||!b)return;
 var hs=b.querySelectorAll(".ovk-vl[data-v]"),i,pick=null;
 for(i=0;i<hs.length;i++){hs[i].classList.remove("cur");if(cx.v>0&&!pick&&+hs[i].getAttribute("data-v")>=cx.v)pick=hs[i]}
 if(cx.v<=0||!pick)return;
 if(+pick.getAttribute("data-v")===cx.v)pick.classList.add("cur");
 var key=cx.code+":"+cx.ch+":"+cx.v;if(S.scrV===key)return;S.scrV=key;
 var top=pick.getBoundingClientRect().top-b.getBoundingClientRect().top+b.scrollTop-8;
 try{b.scrollTo({top:Math.max(0,top),behavior:"smooth"})}catch(e){b.scrollTop=Math.max(0,top)}}
function go(code,c,v,ve){
 var cx=ctx(),ver=cx?cx.ver:"sv";
 if(S.tab==="e")saveRecent(S.q);
 if(narrow())close();
 if(cx&&cx.code===code&&cx.ch===c&&(v<=0||present(code,c,v))){if(v>0)flash(code,c,v,ve);return}
 W.__onkKeepUntil=Date.now()+8000;
 try{history.pushState(null,"",location.pathname+"?ref="+code+"."+c+"&v="+ver)}catch(e){}
 W.dispatchEvent(new CustomEvent("openBibleVerse",{detail:{code:code,chapter:c,version:ver}}));
 if(v>0){var n=0;(function poll(){var c2=ctx();if(c2&&c2.code===code&&c2.ch===c&&present(code,c,v)){setTimeout(function(){flash(code,c,v,ve)},250);return}if(n++<40)setTimeout(poll,150)})()}}

/* ---------- tekenen ---------- */
function sortLabel(){return S.sort==="az"?T("A tot Z","A to Z"):S.sort==="za"?T("Z tot A","Z to A"):T("Bijbelvolgorde","Bible order")}
function pill(kind,label,val){return'<button type="button" class="ovk-pill'+(S.pop===kind?" on":"")+'" data-a="pill:'+kind+'" aria-haspopup="listbox" aria-expanded="'+(S.pop===kind?"true":"false")+'">'+'<span class="ovk-pl">'+esc(label)+"</span> <b>"+esc(val)+"</b>"+IC.down+"</button>"}
function drawCtl(){
 var cx=ctx(),h="",c=$(".ovk-ctl",el);if(!c)return;
 if(S.tab==="e"){
  h+=pill("scope",T("Zoek in:","Search in:"),scopeLabel(S.scope,cx,false));
  h+=pill("sort",T("Sorteer:","Sort:"),sortLabel());
  if(S.pop==="scope"){h+='<div class="ovk-pop" role="listbox" data-pop="scope">';scopesFor(cx).forEach(function(s){var sub=scopeSub(s,cx);h+='<button type="button" role="option" data-a="scope:'+s+'"'+(s===S.scope?' class="on"':"")+"><span>"+esc(scopeLabel(s,cx,true))+(sub?"<small>"+esc(sub)+"</small>":"")+"</span>"+IC.chk+"</button>"});h+="</div>"}
  if(S.pop==="sort"){h+='<div class="ovk-pop" role="listbox" data-pop="sort">';[["order",T("Bijbelvolgorde","Bible order")],["az",T("A tot Z","A to Z")],["za",T("Z tot A","Z to A")]].forEach(function(o){h+='<button type="button" role="option" data-a="sort:'+o[0]+'"'+(o[0]===S.sort?' class="on"':"")+"><span>"+o[1]+"</span>"+IC.chk+"</button>"});h+="</div>"}
 }else{
  var nok=["chapter","book","all"].filter(function(x){return x==="all"||(cx&&cx.code&&(x==="book"||cx.ch))});
  h+=pill("nscope",T("Toon:","Show:"),scopeLabel(S.nscope,cx,false));
  if(S.pop==="nscope"){h+='<div class="ovk-pop" role="listbox" data-pop="nscope">';nok.forEach(function(s){var sub=scopeSub(s,cx);h+='<button type="button" role="option" data-a="nscope:'+s+'"'+(s===S.nscope?' class="on"':"")+"><span>"+esc(s==="all"?T("Alle aantekeningen","All notes"):scopeLabel(s,cx,true))+(sub?"<small>"+esc(sub)+"</small>":"")+"</span>"+IC.chk+"</button>"});h+="</div>"}
 }
 c.innerHTML=h;
 var p=$(".ovk-pop",c),b=$(".ovk-pill.on",c);if(p&&b){var left=Math.min(b.offsetLeft,Math.max(8,c.clientWidth-p.offsetWidth-8));p.style.left=left+"px";p.style.top=(b.offsetTop+b.offsetHeight+4)+"px"}}
function drawTabs(){
 var t=$(".ovk-tabs",el),h='<button type="button" role="tab" data-a="tab:e" class="'+(S.tab==="e"?"on":"")+'" aria-selected="'+(S.tab==="e")+'">'+T("Verkennen","Explore")+"</button>";
 if(signed())h+='<button type="button" role="tab" data-a="tab:n" class="'+(S.tab==="n"?"on":"")+'" aria-selected="'+(S.tab==="n")+'">'+T("Aantekeningen","Notes")+"</button>";
 t.innerHTML=h}
function refLabel(r){return bname(r.code)+" "+r.c+":"+r.v}
function topicsTitle(cx){
 if(S.scope==="chapter")return T("Onderwerpen in dit hoofdstuk","Topics in this chapter");
 if(S.scope==="book"&&cx&&cx.code)return T("Onderwerpen in ","Topics in ")+bname(cx.code);
 if(S.scope==="ot")return T("Onderwerpen in het Oude Testament","Topics in the Old Testament");
 if(S.scope==="nt")return T("Onderwerpen in het Nieuwe Testament","Topics in the New Testament");
 return T("Onderwerpen in de Bijbel","Topics in the Bible")}
function drawExplore(){
 var b=$(".ovk-b",el),cx=ctx(),toks=tokens(S.q),h="";
 if(S.q.trim().length<2){
  if(S.tpick){
   h+='<button type="button" class="ovk-link" data-a="tpback">← '+esc(T("Terug naar onderwerpen","Back to topics"))+"</button>";
   if(S.tbusy){h+='<p class="ovk-hint">'+T("Verzen laden…","Loading verses…")+"</p>";b.innerHTML=h;return}
   var tr=S.tpick.res||[],tt=tCwords(S.tpick.name);
   h+='<div class="ovk-lbl">'+esc(S.tpick.name)+" · "+tr.length+" "+(tr.length===1?T("vers","verse"):T("verzen","verses"))+"</div>";
   if(!tr.length)h+='<p class="ovk-hint">'+esc(T("Geen verzen gevonden in dit bereik.","No verses found in this scope."))+"</p>";
   else{
    tr.slice(0,S.shown).forEach(function(r,i){h+='<button type="button" class="ovk-r" data-a="tr:'+i+'"><span class="ovk-rt">'+hl(r.t,tt)+'</span><span class="ovk-rf">'+esc(refLabel(r))+"</span></button>"});
    if(tr.length>S.shown)h+='<button type="button" class="ovk-more" data-a="more">'+T("Meer resultaten","More results")+"</button>"}
   b.innerHTML=h;return}
  var rc=recent();
  if(rc.length){h+='<div class="ovk-lbl">'+T("Recente zoekopdrachten","Recent searches")+'</div><div class="ovk-chips">';rc.forEach(function(x,i){h+='<button type="button" class="ovk-chip" data-a="rc:'+i+'">'+esc(x)+"</button>"});h+="</div>"}
  if(S.topics&&S.topics.length&&cx){h+='<div class="ovk-lbl">'+esc(topicsTitle(cx))+'</div><div class="ovk-chips">';var tm=S.tmax||40;if(S.sort==="az"||S.sort==="za"){var lastL="";S.topics.slice(0,tm).forEach(function(t,i){var L=String(t.name||"").charAt(0).toUpperCase();if(L!==lastL){lastL=L;h+='</div><div class="ovk-lbl">'+esc(L)+'</div><div class="ovk-chips">'}h+='<button type="button" class="ovk-chip" data-a="tp:'+i+'">'+esc(t.name)+"</button>"})}else if(S.scope==="chapter"){var lastA=-1;S.topics.slice(0,tm).forEach(function(t,i){if(t.a!==lastA){lastA=t.a;h+='</div><div class="ovk-lbl ovk-vl" role="button" tabindex="0" data-v="'+t.a+'" data-a="vs:'+t.a+'">'+esc(T("Vers ","Verse "))+t.a+'</div><div class="ovk-chips">'}h+='<button type="button" class="ovk-chip" data-a="tp:'+i+'">'+esc(t.name)+"</button>"})}else S.topics.slice(0,tm).forEach(function(t,i){h+='<button type="button" class="ovk-chip" data-a="tp:'+i+'">'+esc(t.name)+"</button>"});h+="</div>";if(S.topics.length>tm)h+='<button type="button" class="ovk-link" data-a="tmore">'+esc(T("Toon meer","Show more"))+" ("+(S.topics.length-tm)+")</button>"}
  h+='<p class="ovk-hint">'+esc(T("Zoek een woord of naam in dit hoofdstuk, dit boek of de hele Bijbel. Kies hierboven waar je zoekt.","Search for a word or name in this chapter, this book or the whole Bible. Choose above where to search."))+"</p>";
  b.innerHTML=h;return}
 if(S.busy){b.innerHTML='<p class="ovk-hint">'+T("Zoeken…","Searching…")+"</p>";return}
 if(S.tm&&S.tm.length){h+='<div class="ovk-lbl">'+esc(T("Onderwerpen","Topics"))+(S.tmN>S.tm.length?" ("+S.tmN+")":"")+'</div><div class="ovk-chips">';S.tm.forEach(function(t,i){h+='<button type="button" class="ovk-chip" data-a="tm:'+i+'">'+esc(t.name)+"</button>"});h+="</div>"}
 var n=S.res.length,nh=noteHitsAll();
 if(!n){
  h+='<p class="ovk-hint">'+esc(T("Geen verzen gevonden voor","No verses found for"))+" “"+esc(S.q.trim())+"”"+(S.scope==="chapter"?" "+esc(T("in dit hoofdstuk.","in this chapter.")):S.scope==="book"?" "+esc(T("in dit boek.","in this book.")):".")+"</p>";
  if(S.scope==="chapter"||S.scope==="book")h+='<button type="button" class="ovk-link" data-a="toall">'+T("Zoek in de hele Bijbel","Search the whole Bible")+IC.go+"</button>";
 }else{
  h+='<div class="ovk-lbl">'+n+" "+(n===1?T("vers","verse"):T("verzen","verses"))+"</div>";
  S.res.slice(0,S.shown).forEach(function(r,i){h+='<button type="button" class="ovk-r" data-a="r:'+i+'"><span class="ovk-rt">'+hl(r.t,toks)+'</span><span class="ovk-rf">'+esc(refLabel(r))+"</span></button>"});
  if(n>S.shown)h+='<button type="button" class="ovk-more" data-a="more">'+T("Meer resultaten","More results")+"</button>";
  if((S.scope==="chapter"||S.scope==="book"))h+='<button type="button" class="ovk-link" data-a="toall">'+T("Zoek ook in de hele Bijbel","Also search the whole Bible")+IC.go+"</button>"}
 if(nh)h='<button type="button" class="ovk-link ovk-link-n" data-a="tonotes">'+nh+" "+T("in je aantekeningen","in your notes")+IC.go+"</button>"+h;
 b.innerHTML=h}
function fmtDate(s){try{return new Date(s).toLocaleDateString(en()?"en-GB":"nl-NL",{day:"numeric",month:"short",year:"numeric"})}catch(e){return""}}
function drawNotes(){
 var b=$(".ovk-b",el),h="",cx=ctx(),toks=tokens(S.nq);
 if(S.nstate==="load"||(S.nstate==="idle")){b.innerHTML='<p class="ovk-hint">'+T("Aantekeningen laden…","Loading notes…")+"</p>";return}
 if(S.nstate==="err"){b.innerHTML='<p class="ovk-hint">'+T("Aantekeningen laden lukte niet.","Could not load your notes.")+'</p><button type="button" class="ovk-link" data-a="retry">'+T("Opnieuw proberen","Try again")+"</button>";return}
 if(S.nstate==="out"){b.innerHTML='<p class="ovk-hint">'+T("Log in om je aantekeningen te zien.","Sign in to see your notes.")+"</p>";return}
 var l=noteList();
 if(!l.length){
  var any=S.notes&&S.notes.length;
  h+='<p class="ovk-hint">'+esc(S.nq.trim()?T("Geen aantekeningen gevonden.","No notes found."):S.nscope==="chapter"?T("Je hebt nog geen aantekeningen bij dit hoofdstuk.","You have no notes on this chapter yet."):S.nscope==="book"?T("Je hebt nog geen aantekeningen bij dit boek.","You have no notes on this book yet."):T("Je hebt nog geen aantekeningen.","You have no notes yet."))+"</p>";
  if(S.nscope!=="all"&&any)h+='<button type="button" class="ovk-link" data-a="nall">'+T("Toon al je aantekeningen","Show all your notes")+IC.go+"</button>";
  else if(!any)h+='<p class="ovk-hint">'+esc(T("Tik op een vers en kies Aantekening om er een te maken.","Tap a verse and choose Note to add one."))+"</p>";
  b.innerHTML=h;return}
 h+='<div class="ovk-lbl">'+l.length+" "+(l.length===1?T("aantekening","note"):T("aantekeningen","notes"))+"</div>";
 l.slice(0,S.shown).forEach(function(n,i){
  var ref=n.chOnly?bname(n.code)+" "+n.c:bname(n.code)+" "+n.c+":"+n.vs+(n.ve>n.vs?"–"+n.ve:""),q=n.chOnly?"":verseText(cx?cx.ver:"sv",n.code,n.c,n.vs),ds=fmtDate(n.upd),dt=ds+(n.grp?(ds?" · ":"")+T("Leesgroep","Reading group"):"");
  h+='<button type="button" class="ovk-n" data-a="n:'+i+'"><span class="ovk-nf">'+esc(ref)+'</span>'+(q?'<span class="ovk-nq">'+esc(q)+"</span>":"")+'<span class="ovk-nb">'+hl(n.body,toks)+'</span><span class="ovk-nd">'+esc(dt)+"</span></button>"});
 if(l.length>S.shown)h+='<button type="button" class="ovk-more" data-a="more">'+T("Meer aantekeningen","More notes")+"</button>";
 b.innerHTML=h}
function draw(){
 if(!el||!S.open)return;
 drawTabs();drawCtl();
 inp.placeholder=S.tab==="e"?T("Zoek verzen met…","Find verses containing…"):T("Zoek in je aantekeningen…","Search your notes…");
 inp.setAttribute("aria-label",inp.placeholder);
 el.setAttribute("aria-label",T("Verkennen","Explore"));
 $(".ovk-x",el).setAttribute("aria-label",T("Sluiten","Close"));
 if(S.tab==="e")drawExplore();else drawNotes();syncVerse()}

/* ---------- open, sluit, plaats ---------- */
function place(){
 if(!el)return;var ls=$(".library-scroll"),top=12;
 if(ls&&ls.parentElement){var r=ls.parentElement.getBoundingClientRect();if(r.height>0&&r.bottom>0)top=Math.round(r.bottom)+8}
 el.style.setProperty("--ovk-top",top+"px")}
function css(){
 if($("#ovk-css"))return;var s=D.createElement("style");s.id="ovk-css";
 s.textContent=[
 ".ovk,.ovk *{box-sizing:border-box}",
 ".ovk{position:fixed;z-index:9972;display:none;flex-direction:column;top:var(--ovk-top,72px);right:12px;bottom:12px;width:min(420px,calc(100vw - 24px));background:var(--surface,#fff);color:var(--ink,#1d2b33);font:400 14px/1.45 Inter,system-ui,sans-serif;border:1px solid rgba(29,43,51,.1);border-radius:16px;box-shadow:0 8px 30px rgba(0,0,0,.16);overflow:hidden;-webkit-font-smoothing:antialiased}",
 ".ovk.open{display:flex}",
 ".ovk-sc{position:fixed;inset:0;z-index:9971;background:rgba(29,43,51,.32);display:none}",
 "@media (max-width:767px),(max-height:500px) and (pointer:coarse){.ovk{top:auto;left:0;right:0;bottom:0;width:auto;height:min(84dvh,calc(100dvh - 40px));border-radius:16px 16px 0 0;padding-bottom:env(safe-area-inset-bottom,0px)}.ovk-sc.open{display:block}}",
 ".ovk button{font-family:inherit;-webkit-tap-highlight-color:transparent}",
 ".ovk-h{display:flex;align-items:flex-start;gap:8px;padding:14px 14px 0 20px;flex:none}",
 ".ovk-tabs{display:flex;gap:22px;flex:1;min-width:0;border-bottom:1px solid var(--line,#eef1f3)}",
 ".ovk-tabs button{background:none;border:0;border-bottom:2px solid transparent;margin-bottom:-1px;padding:8px 2px 10px;font:600 15px/1.2 Inter,system-ui,sans-serif;color:var(--ink-muted,#9aa7af);cursor:pointer;white-space:nowrap}",
 ".ovk-tabs button.on{color:var(--terracotta,#29546C);border-bottom-color:var(--terracotta,#29546C)}",
 ".ovk-x{width:32px;height:32px;border-radius:50%;border:0;background:var(--paper-deep,#eaeef0);color:var(--ink-soft,#29546C);display:flex;align-items:center;justify-content:center;flex:none;cursor:pointer}",
 ".ovk-x:hover{background:var(--line-strong,#d2d9dd)}",
 ".ovk svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;flex:none}",
 ".ovk-sf{display:flex;align-items:center;gap:10px;margin:14px 16px 0;padding:0 14px;height:44px;border:1px solid rgba(29,43,51,.15);border-radius:999px;background:var(--surface,#fff);flex:none;color:var(--ink-muted,#9aa7af)}",
 ".ovk-sf:focus-within{border-color:rgba(41,84,108,.5);box-shadow:0 0 0 3px rgba(41,84,108,.18)}",
 ".ovk .ovk-in{flex:1;min-width:0;height:100%;border:0!important;outline:0!important;box-shadow:none!important;background:none!important;padding:0!important;font:500 15px/1.2 Inter,system-ui,sans-serif;color:var(--ink,#1d2b33)}",
 ".ovk .ovk-in::placeholder{color:var(--ink-muted,#9aa7af);font-weight:400}",
 "@media (max-width:767px){.ovk .ovk-in{font-size:16px}}",
 ".ovk-ctl{position:relative;display:flex;flex-wrap:wrap;gap:8px;padding:12px 16px 4px;flex:none}",
 ".ovk-pill{display:inline-flex;align-items:center;gap:6px;border:0;background:var(--paper-deep,#eaeef0);border-radius:999px;padding:8px 12px;font:500 13px/1.1 Inter,system-ui,sans-serif;color:var(--ink,#1d2b33);cursor:pointer;max-width:100%;text-align:left}",
 ".ovk-pill b{font-weight:700}.ovk-pill svg{width:14px;height:14px}",
 "@media (max-width:479px){.ovk-pl{display:none}}",
 ".ovk-pill:hover,.ovk-pill.on{background:var(--line-strong,#d2d9dd)}",
 ".ovk-pop{position:absolute;z-index:4;min-width:230px;max-width:calc(100% - 16px);background:var(--surface,#fff);border:1px solid rgba(29,43,51,.1);border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.16);padding:6px}",
 ".ovk-pop button{width:100%;display:flex;align-items:center;gap:10px;justify-content:space-between;border:0;background:none;border-radius:10px;padding:10px;text-align:left;font:600 14px/1.2 Inter,system-ui,sans-serif;color:var(--ink,#1d2b33);cursor:pointer}",
 ".ovk-pop button:hover{background:var(--paper-deep,#eaeef0)}",
 ".ovk-pop small{display:block;font-weight:500;color:var(--ink-muted,#9aa7af);font-size:12px;margin-top:2px}",
 ".ovk-pop svg{display:none;color:var(--terracotta,#29546C)}.ovk-pop button.on svg{display:block}",
 ".ovk-b{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:4px 16px 20px}",
 ".ovk-lbl{font:700 11.5px/1 Inter,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--ink-muted,#9aa7af);margin:14px 4px 10px}",
 ".ovk-r{display:block;width:100%;text-align:left;border:0;background:none;border-radius:12px;padding:10px 12px;margin:0 0 2px;cursor:pointer;color:inherit}",
 ".ovk-r:hover,.ovk-r:focus-visible{background:var(--paper-deep,#eaeef0)}",
 ".ovk-rt{display:block;border-left:3px solid var(--line-strong,#d2d9dd);padding-left:12px;font:400 15.5px/1.5 Inter,system-ui,sans-serif;color:var(--ink,#1d2b33);overflow-wrap:anywhere}",
 ".ovk-rf{display:block;padding-left:15px;margin-top:4px;font:500 12.5px/1.2 Inter,system-ui,sans-serif;color:var(--ink-muted,#9aa7af)}",
 ".ovk mark{background:rgba(255,214,0,.35);color:inherit;border-radius:3px;padding:0 1px}",
 ".ovk-chips{display:flex;flex-wrap:wrap;gap:8px}",
 ".ovk-vl[data-v]{cursor:pointer;border-radius:8px;margin-left:-6px;padding:2px 6px}.ovk-vl[data-v]:hover{background:var(--paper-deep,#eaeef0)}.ovk-vl.cur{color:var(--terracotta,#29546C)}",
 ".ovk-chip{border:0;background:var(--paper-deep,#eaeef0);border-radius:10px;padding:8px 11px;font:500 13px/1.25 Inter,system-ui,sans-serif;color:var(--ink,#1d2b33);cursor:pointer;text-align:left;max-width:100%;overflow-wrap:anywhere}",
 ".ovk-chip:hover{background:var(--line-strong,#d2d9dd)}",
 ".ovk-hint{margin:16px 4px;color:var(--ink-muted,#9aa7af);font:400 13px/1.5 Inter,system-ui,sans-serif}",
 ".ovk-link{display:flex;align-items:center;gap:6px;border:0;background:none;padding:10px 4px;font:600 13px/1.2 Inter,system-ui,sans-serif;color:var(--terracotta,#29546C);cursor:pointer;text-align:left}",
 ".ovk-link svg{width:16px;height:16px}.ovk-link:hover{color:var(--terracotta-deep,#2c4757)}",
 ".ovk-link-n{background:var(--paper-deep,#eaeef0);border-radius:12px;padding:10px 12px;margin-top:10px;width:100%;justify-content:space-between}",
 ".ovk-more{display:block;width:100%;border:1px solid rgba(29,43,51,.15);background:var(--surface,#fff);border-radius:10px;padding:10px;margin:10px 0 2px;font:600 13px/1.2 Inter,system-ui,sans-serif;color:var(--ink,#1d2b33);cursor:pointer}",
 ".ovk-more:hover{background:var(--paper-deep,#eaeef0)}",
 ".ovk-n{display:block;width:100%;text-align:left;border:1px solid rgba(29,43,51,.1);background:var(--surface,#fff);border-radius:14px;padding:12px 14px;margin:0 0 10px;cursor:pointer;color:inherit}",
 ".ovk-n:hover{border-color:#c5d0d6;background:var(--paper,#f4f6f7)}",
 ".ovk-nf{display:block;font:700 13px/1.2 Inter,system-ui,sans-serif;color:var(--terracotta,#29546C)}",
 ".ovk-nq{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin-top:6px;border-left:3px solid var(--line-strong,#d2d9dd);padding-left:10px;font:400 13px/1.45 Inter,system-ui,sans-serif;color:var(--ink-soft,#29546C)}",
 ".ovk-nb{display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden;margin-top:8px;font:400 14px/1.5 Inter,system-ui,sans-serif;color:var(--ink,#1d2b33);overflow-wrap:anywhere;white-space:pre-wrap}",
 ".ovk-nd{display:block;margin-top:8px;font:500 12px/1.2 Inter,system-ui,sans-serif;color:var(--ink-muted,#9aa7af)}"
 ].join("\n");D.head.appendChild(s)}
function build(){
 css();
 sc=D.createElement("div");sc.className="ovk-sc";sc.addEventListener("click",close);D.body.appendChild(sc);
 el=D.createElement("div");el.className="ovk";el.id="ovk";el.setAttribute("role","dialog");
 el.innerHTML='<div class="ovk-h"><div class="ovk-tabs" role="tablist"></div><button type="button" class="ovk-x" data-a="x">'+IC.x+'</button></div><div class="ovk-sf">'+IC.search+'<input type="search" class="ovk-in" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="search"></div><div class="ovk-ctl"></div><div class="ovk-b"></div>';
 D.body.appendChild(el);inp=$(".ovk-in",el);
 inp.addEventListener("input",function(){
  if(S.tab==="e"){S.q=inp.value;S.tpick=null}else S.nq=inp.value;
  S.pop=null;clearTimeout(timer);S.shown=50;
  if(S.tab==="e")timer=setTimeout(function(){if(S.q.trim().length<2){loadTopics(ctx());draw()}else run()},140);else timer=setTimeout(draw,90)});
 inp.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();if(S.tab==="e"){saveRecent(S.q);clearTimeout(timer);run()}inp.blur&&narrow()&&inp.blur()}});
 el.addEventListener("click",onClick);
 D.addEventListener("pointerdown",function(e){if(S.open&&S.pop&&!e.target.closest(".ovk-pop,.ovk-pill")){S.pop=null;drawCtl()}});
 D.addEventListener("keydown",function(e){if(e.key==="Escape"&&S.open){if(S.pop){S.pop=null;drawCtl()}else close()}});
 W.addEventListener("resize",function(){if(S.open)place()})}
function setTab(t){
 if(t==="n"&&!signed())t="e";
 S.tab=t;S.pop=null;S.shown=50;inp.value=t==="e"?S.q:S.nq;
 if(t==="n"&&(S.nstate==="idle"||S.nstate==="err"||S.nstate==="ok"))loadNotes();
 draw()}
function onClick(e){
 var b=e.target.closest("[data-a]");if(!b)return;var a=b.getAttribute("data-a"),p=a.split(":"),k=p[0],v=p[1];
 if(k==="x"){close();return}
 if(k==="tab"){setTab(v);return}
 if(k==="pill"){S.pop=S.pop===v?null:v;drawCtl();return}
 if(k==="scope"){S.scope=v;S.scopeSet=true;if(!S.sortSet)S.sort="order";S.pop=null;S.tpick=null;S.shown=50;if(S.q.trim().length>=2)run();else{loadTopics(ctx());draw()}return}
 if(k==="sort"){S.sort=v;S.sortSet=true;S.pop=null;if(S.q.trim().length>=2)run();else if(S.tpick){sortTopicRes(S.tpick.res);draw()}else{loadTopics(ctx());draw()}return}
 if(k==="nscope"){S.nscope=v;S.nscopeSet=true;S.pop=null;S.shown=50;draw();return}
 if(k==="toall"){S.scope="all";S.scopeSet=true;if(!S.sortSet)S.sort="order";S.tpick=null;run();return}
 if(k==="nall"){S.nscope="all";S.nscopeSet=true;S.nq="";inp.value="";draw();return}
 if(k==="more"){S.shown+=50;draw();return}
 if(k==="retry"){loadNotes();draw();return}
 if(k==="rc"){var q=recent()[+v];if(q){S.q=q;S.tpick=null;inp.value=q;run()}return}
 if(k==="tm"){var tt=S.tm&&S.tm[+v];if(!tt)return;rid++;S.q="";S.tm=[];inp.value="";S.busy=false;S.scope="all";S.scopeSet=true;openTopic(tt);return}
 if(k==="tmore"){S.tmax=(S.tmax||40)+(S.scope==="chapter"?400:200);draw();return}
 if(k==="vs"){var cx2=ctx();if(!cx2)return;var vn=+v;if(cx2.v>0)goVerse(cx2,vn,vn);else flash(cx2.code,cx2.ch,vn,vn);return}
 if(k==="tp"){openTopic(S.topics&&S.topics[+v]);return}
 if(k==="tpback"){S.tpick=null;S.shown=50;loadTopics(ctx());draw();return}
 if(k==="tr"){var tr=S.tpick&&S.tpick.res&&S.tpick.res[+v];if(tr)go(tr.code,tr.c,tr.v,tr.v);return}
 if(k==="tonotes"){S.nq=S.q;S.nscope="all";S.nscopeSet=true;setTab("n");return}
 if(k==="r"){var r=S.res[+v];if(r)go(r.code,r.c,r.v,r.v);return}
 if(k==="n"){var n=noteList()[+v];if(n)go(n.code,n.c,n.chOnly?0:n.vs,n.chOnly?0:n.ve)}}
function open(){
 if(!OV()){var n=0;(function w(){if(OV())open();else if(n++<30)setTimeout(w,200)})();return}
 if(!el)build();
 S.open=true;S.pop=null;S.shown=50;
 var cx=fixScopes();S.sig=sig();
 place();el.classList.add("open");sc.classList.add("open");
 if(!signed())S.tab="e";
 inp.value=S.tab==="e"?S.q:S.nq;
 loadTopics(cx);
 if(signed()&&S.nstate!=="load")loadNotes();
 if(S.q.trim().length>=2)run();else draw();
 try{if(!W.matchMedia("(pointer:coarse)").matches)inp.focus()}catch(e){}
 clearInterval(tick);tick=setInterval(function(){
  if(!S.open)return;
  if(!$(".library-scroll")){close();return}
  place();var s=sig();
  if(s!==S.sig){S.sig=s;var c=fixScopes();loadTopics(c);if(signed()&&S.nstate==="out")loadNotes();if(S.tab==="e"&&S.q.trim().length>=2)run();else draw()}},600)}
function sig(){var c=ctx()||{};return[c.code,c.ch,c.v||0,c.ver,en()?1:0,signed()?1:0,S.scope].join("|")}
function close(){
 if(!S.open)return;S.open=false;clearInterval(tick);
 if(el)el.classList.remove("open");if(sc)sc.classList.remove("open")}
W.__onkVerkenOpen=open;W.__onkVerkenClose=close;
if(W.__onkVerkenWant){W.__onkVerkenWant=0;open()}
})();
