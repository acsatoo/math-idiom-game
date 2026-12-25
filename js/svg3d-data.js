/* v253 進遊戲前預載＋loading 畫面（載入器 Promise 化、進度回報、圖片解碼）；v247 長尾emoji全換3D（閱讀/身體/拼讀/情境，lt-* chunk 048-058＋en-pics重用，pic3dHtml未載入保底emoji）；v242 賽車系列3D化（v241 算式海賊王3D化（v240 SVG全面3D化第一批：chunk lazy載入，placeholder換圖 */
window.SVG3D_DATA=window.SVG3D_DATA||{};
window.SVG3D_CHUNK={"bank-bottom": 1, "bank-top": 1, "blaze": 1, "chest": 2, "coin": 2, "crest": 2, "croc": 3, "dragon": 3, "fluffy": 3, "gacha": 4, "guinea-pig": 4, "hero-ollie": 4, "hero-shan": 5, "hero-vic": 5, "mole-angry": 6, "mole-laugh": 6, "mole-normal": 6, "mole-spit": 7, "mole-squished": 7, "puff": 7, "shadow": 8, "shin-doubt": 8, "shin-happy": 8, "shin-normal": 9, "shin-sad": 9, "slash": 10, "snooze": 10, "sparky": 11, "splash": 11, "sprout": 11, "gp-wheel-0": 12, "gp-wheel-1": 12, "gp-wheel-2": 13, "gp-wheel-3": 13, "gp-wheel-4": 14, "gp-wheel-5": 14, "trench-bg": 15, "trench-spider": 16, "trench-scorpion": 16, "trench-centipede": 17, "trench-hero": 17, "pirate-bg": 18, "pirate-luffy": 18, "pirate-sanji": 19, "pirate-zoro": 19, "pirate-usopp": 19, "pirate-franky": 20, "pirate-nami": 20, "pirate-chopper": 20, "pirate-tnt": 21, "pirate-knife": 21, "pirate-rock": 21, "pirate-treasure": 21, "race-bg": 22, "race-car-red": 22, "race-car-pink": 22, "race-car-blue": 23, "race-cone": 23, "race-tires": 23, "race-flag": 23, "race-trophy": 23, "race-nitro": 24, "race-pine": 24, "race-palm": 24, "race-arch": 24, "race-medal": 25, "snake-bg": 26, "snake-head": 26, "snake-body": 26, "snake-tail": 26, "snake-food-yellow": 26, "snake-food-teal": 26, "snake-food-orange": 26, "snake-food-purple": 26, "fruit-bg": 27, "fruit-watermelon": 27, "fruit-orange": 27, "fruit-apple": 27, "fruit-lemon": 27, "fruit-grapes": 27, "fruit-kiwi": 27, "fruit-watermelon-half": 28, "fruit-orange-half": 28, "fruit-apple-half": 28, "fruit-lemon-half": 28, "fruit-grapes-half": 28, "fruit-kiwi-half": 28, "fruit-blade": 28, "fruit-splash": 28, "magnet-bg": 29, "magnet-scorpion": 29, "magnet-firecracker": 29, "magnet-strawberry": 29, "magnet-apple": 29, "magnet-banana": 29, "magnet-bomb": 29, "magnet-bar": 29, "magnet-poop": 30, "magnet-burger": 30, "magnet-donut": 30, "magnet-rock": 30, "magnet-cactus": 30, "magnet-pizza": 30, "magnet-watermelon": 30, "magnet-icecream": 30, "scale-bg": 31, "scale-beam": 31, "scale-base": 31, "scale-weight-gold": 31, "scale-weight-iron": 31, "scale-mystery": 31, "scale-ruler": 31, "scale-beaker": 31, "reading-butterfly": 32, "reading-detective": 32, "doctor-eye": 32, "doctor-nose": 32, "doctor-ear": 32, "doctor-brain": 32, "doctor-mascot": 33, "doctor-hand": 33, "reading-apple": 33, "reading-banana": 33, "doctor-soap": 33, "reading-strawberry": 33, "doctor-tooth": 34, "reading-book": 34, "doctor-heart": 34, "doctor-toothbrush": 34, "reading-carrot": 34, "doctor-mouth": 34, "doctor-broccoli": 34, "phonics-mascot": 35, "dialog-teacher": 35, "dialog-coach": 35, "dialog-waiter": 35, "dialog-moon": 35, "dialog-doctor": 35, "phonics-speaker": 36, "dialog-girl": 36, "dialog-grandma": 36, "dialog-clerk": 36, "dialog-boy": 36, "phonics-box": 36, "dialog-wave": 36, "phonics-headphones": 37, "dialog-mom": 37, "dialog-pharmacist": 37, "dialog-you": 37, "dialog-driver": 37, "phonics-bird": 37, "dialog-dad": 37, "card-back": 38, "connect-orb": 38, "search-stone": 39, "search-treasure": 39, "search-magnifier": 39, "timed-hourglass": 40, "timed-rocket": 40, "column-glove": 40, "sudoku-wood": 41, "column-bg": 41, "search-bg": 42, "timed-bg": 42, "sudoku-bg": 43, "word-bg": 44, "word-tablet": 44, "meaning-bg": 44, "meaning-scroll": 45, "meaning-plaque": 45, "blank-stone": 45, "blank-owl": 45, "context-bg": 45, "typo-mascot": 46, "en-cloud": 46, "en-cloud-groove": 46, "measure-bg": 46, "measure-basket": 47, "lt-soy-milk": 48, "lt-tanghulu": 48, "lt-bok-choy": 48, "lt-brown-rice": 48, "lt-whole-wheat-bread": 48, "lt-chicken-breast": 49, "lt-bubble-tea": 49, "lt-water-spinach": 49, "lt-steamed-bun": 49, "lt-pork": 49, "lt-potato-chips": 50, "lt-chicken-cutlet": 50, "lt-leafy-greens": 50, "lt-breakfast": 50, "lt-green-apple": 50, "lt-apple-ground": 51, "lt-bread-roll": 51, "lt-fingernail": 51, "lt-lips": 51, "lt-blood-drop": 51, "lt-cover-eyes": 51, "lt-chest-body": 52, "lt-face-mask": 52, "lt-stretch": 52, "lt-begging": 52, "lt-men": 52, "lt-thinking-face": 53, "lt-team": 53, "lt-dream": 53, "lt-walking": 53, "lt-praying-hands": 54, "lt-no-gesture": 54, "lt-raising-hand": 54, "lt-yummy-face": 54, "lt-chick": 54, "lt-kitchen": 54, "lt-shop": 55, "lt-train-station": 55, "lt-paper-plane": 55, "lt-litter": 55, "lt-light-green": 55, "lt-light-yellow": 55, "lt-light-red": 56, "lt-number-1": 56, "lt-number-2": 56, "lt-number-3": 56, "lt-number-6": 56, "lt-number-10": 56, "lt-checkmark": 57, "lt-sos": 57, "lt-repeat": 57, "lt-partly-cloudy": 57, "lt-pill": 57, "lt-wheel": 58, "lt-wish-star": 58, "lt-chopsticks": 58, "lt-mud-puddle": 58, "harpoon-bg": 60, "harpoon-fish-0": 61, "harpoon-fish-1": 61, "harpoon-fish-2": 61, "harpoon-fish-3": 61, "harpoon-fish-4": 61, "harpoon-fish-5": 61, "harpoon-shark": 62, "harpoon-turtle": 62, "harpoon-octopus": 62, "harpoon-tuna": 63, "harpoon-puffer": 63, "harpoon-manta": 63, "harpoon-seahorse": 64, "harpoon-jellyfish": 64};
(function(){var loading={},loaded={},images={},enLoading={},enLoaded={},enImages={};
var BLANK='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
var CHUNK_TIMEOUT=10000;
function swap(im,data){im.src='data:image/webp;base64,'+data;im.removeAttribute('data-svg3d');im.removeAttribute('data-enpic');
var p=im.parentNode;if(p&&p.querySelector){var f=p.querySelector('[data-pic3d-fallback]');if(f)f.style.display='none';}}
function refresh(){document.querySelectorAll('img[data-svg3d]').forEach(function(im){var k=im.getAttribute('data-svg3d');if(window.SVG3D_DATA[k])swap(im,window.SVG3D_DATA[k]);else if(window.SVG3D_CHUNK[k])load(window.SVG3D_CHUNK[k]);});
document.querySelectorAll('img[data-enpic]').forEach(function(im){var k=im.getAttribute('data-enpic');var d=window.EN_PIC_DATA&&window.EN_PIC_DATA[k];if(d)swap(im,d);else loadEnPic(k);});}
/* v253：chunk 載入 Promise 化（去重、逾時/失敗 resolve 不 reject，loading 畫面永遠不會卡死；
   失敗清掉紀錄，之後還能重試）。回傳 true=載入成功。 */
function loadScript(src){return new Promise(function(resolve){var done=false;var s=document.createElement('script');
var timer=setTimeout(function(){finish(false);},CHUNK_TIMEOUT);
function finish(ok){if(done)return;done=true;clearTimeout(timer);resolve(ok);}
s.src=src;s.onload=function(){finish(true);};s.onerror=function(){finish(false);};
document.head.appendChild(s);});}
function load(n){if(loaded[n])return Promise.resolve(true);
if(loading[n])return loading[n];
loading[n]=loadScript('js/svg3d-'+String(n).padStart(3,'0')+'.js?v=269').then(function(ok){
delete loading[n];if(ok){loaded[n]=1;refresh();}return ok;});
return loading[n];}
function loadEnChunk(n){if(enLoaded[n])return Promise.resolve(true);
if(enLoading[n])return enLoading[n];
enLoading[n]=loadScript('js/en-pics-'+n+'.js?v=269').then(function(ok){
delete enLoading[n];if(ok){enLoaded[n]=1;refresh();}return ok;});
return enLoading[n];}
function loadEnPic(slug){var n=window.EN_PIC_CHUNK&&window.EN_PIC_CHUNK[slug];
if(!n)return Promise.resolve(false);return loadEnChunk(n);}
window.loadSvg3dChunk=load;
window.loadEnPicChunk=loadEnChunk;
window.loadEnPicSlug=loadEnPic;
window.svg3dChunkLoaded=function(n){return !!loaded[n];};
window.enPicChunkLoaded=function(n){return !!enLoaded[n];};
/* 依 key 前綴找齊所有 svg3d key（進遊戲前預載用） */
window.svg3dKeysForPrefixes=function(prefixes){var out=[];
Object.keys(window.SVG3D_CHUNK).forEach(function(k){
for(var i=0;i<prefixes.length;i++){if(k===prefixes[i]||k.indexOf(prefixes[i])===0){out.push(k);break;}}});
return out;};
/* chunk 資料到手後先解碼圖片，canvas 遊戲第一幀就畫得出 3D 圖、不閃舊圖 */
function decodeData(data,cache,key){if(!data)return Promise.resolve(false);
if(!cache[key]){cache[key]=new Image();cache[key].src='data:image/webp;base64,'+data;}
var im=cache[key];
if(im.complete&&im.naturalWidth)return Promise.resolve(true);
if(im.decode)return im.decode().then(function(){return true;},function(){return false;});
return new Promise(function(r){im.onload=function(){r(true);};im.onerror=function(){r(false);};});}
window.decodeSvg3dKeys=function(keys){return Promise.all((keys||[]).map(function(k){
return decodeData(window.SVG3D_DATA[k],images,k);}));};
window.svg3dImg=function(key,cls){var d=window.SVG3D_DATA[key];if(d)return '<img class="'+(cls||'')+'" src="data:image/webp;base64,'+d+'" alt="" aria-hidden="true" draggable="false">';
var n=window.SVG3D_CHUNK[key];if(n)load(n);
return '<img class="'+(cls||'')+'" data-svg3d="'+key+'" src="'+BLANK+'" alt="" aria-hidden="true" draggable="false">';};
window.svg3dImage=function(key){var d=window.SVG3D_DATA[key];if(!d){var n=window.SVG3D_CHUNK[key];if(n)load(n);return null;}if(!images[key]){images[key]=new Image();images[key].src='data:image/webp;base64,'+d;}return images[key].complete&&images[key].naturalWidth?images[key]:null;};
/* v247 長尾圖：spec='en:<en-pics slug>' 或 'svg:<svg3d key>'（new 圖 key 以 lt- 開頭）；
   chunk lazy 載入，未載入先顯示保底 emoji，載入後自動換圖並隱藏 emoji。size 為 CSS 長度（px/em/rem）。 */
window.pic3dHtml=function(spec,size,fallbackEmoji){if(!spec)return fallbackEmoji||'';
var i=spec.indexOf(':'),kind=i<0?'svg':spec.slice(0,i),key=i<0?spec:spec.slice(i+1);
var data=kind==='en'?(window.EN_PIC_DATA&&window.EN_PIC_DATA[key]):window.SVG3D_DATA[key];
if(!data){if(kind==='en')loadEnPic(key);else if(window.SVG3D_CHUNK[key])load(window.SVG3D_CHUNK[key]);}
var attr=data?'':(kind==='en'?' data-enpic="'+key+'"':' data-svg3d="'+key+'"');
return '<span class="pic3d-wrap" style="position:relative;display:inline-block;width:'+size+';height:'+size+';vertical-align:middle;flex:none">'
+'<span data-pic3d-fallback="1" aria-hidden="true" style="position:absolute;inset:0;display:'+(data?'none':'flex')+';align-items:center;justify-content:center;font-size:calc('+size+' * 0.78);line-height:1">'+(fallbackEmoji||'')+'</span>'
+'<img'+attr+' src="'+(data?'data:image/webp;base64,'+data:BLANK)+'" alt="" aria-hidden="true" draggable="false" style="position:absolute;left:0;top:0;width:100%;height:100%;object-fit:contain;display:block"></span>';};
window.pic3dPreload=function(specs){(specs||[]).forEach(function(spec){if(!spec)return;var i=spec.indexOf(':'),kind=i<0?'svg':spec.slice(0,i),key=i<0?spec:spec.slice(i+1);
if(kind==='en'){if(!(window.EN_PIC_DATA&&window.EN_PIC_DATA[key]))loadEnPic(key);}
else if(!window.SVG3D_DATA[key]&&window.SVG3D_CHUNK[key])load(window.SVG3D_CHUNK[key]);});};
/* v240: cached placeholder strings (e.g. COIN_SVG made at startup) may enter DOM after chunk loaded; observer swaps them. */
if(window.MutationObserver){new MutationObserver(function(){refresh();}).observe(document.documentElement,{childList:true,subtree:true});}
})();
