/* v238 SVG全面3D化第一批：chunk lazy載入，placeholder換圖 */
window.SVG3D_DATA=window.SVG3D_DATA||{};
window.SVG3D_CHUNK={"bank-bottom": 1, "bank-top": 1, "blaze": 1, "chest": 2, "coin": 2, "crest": 2, "croc": 3, "dragon": 3, "fluffy": 3, "gacha": 4, "guinea-pig": 4, "hero-ollie": 4, "hero-shan": 5, "hero-vic": 5, "mole-angry": 6, "mole-laugh": 6, "mole-normal": 6, "mole-spit": 7, "mole-squished": 7, "puff": 7, "shadow": 8, "shin-doubt": 8, "shin-happy": 8, "shin-normal": 9, "shin-sad": 9, "slash": 10, "snooze": 10, "sparky": 11, "splash": 11, "sprout": 11, "gp-wheel-0": 12, "gp-wheel-1": 12, "gp-wheel-2": 13, "gp-wheel-3": 13, "gp-wheel-4": 14, "gp-wheel-5": 14};
(function(){var loading={};
function load(n){if(loading[n])return;loading[n]=1;var s=document.createElement('script');s.src='js/svg3d-'+String(n).padStart(3,'0')+'.js?v=238';s.onload=function(){document.querySelectorAll('img[data-svg3d]').forEach(function(im){var k=im.getAttribute('data-svg3d');if(window.SVG3D_DATA[k]){im.src='data:image/webp;base64,'+window.SVG3D_DATA[k];im.removeAttribute('data-svg3d');}});};document.head.appendChild(s);}
window.svg3dImg=function(key,cls){var d=window.SVG3D_DATA[key];if(d)return '<img class="'+(cls||'')+'" src="data:image/webp;base64,'+d+'" alt="" aria-hidden="true" draggable="false">';
var n=window.SVG3D_CHUNK[key];if(n)load(n);
return '<img class="'+(cls||'')+'" data-svg3d="'+key+'" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==" alt="" aria-hidden="true" draggable="false">';};
})();
