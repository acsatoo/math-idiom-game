/* 怪獸 3D 圖 base64 內嵌（push-files 只支援 UTF-8，單檔上限）：100 隻拆 63 個 chunk
   （js/monsters-001..063.js，每檔 <75KB）lazy 載入；超大圖 base64 切 #1/#2 兩段組裝。
   本檔只放 id→chunk 對照與載入器，getMonsterImgSrc 先回透明佔位、chunk 載入後自動換 3D 圖。 */
window.MONSTER_IMAGE_DATA={};
window.MONSTER_CHUNK={"slime":"001","goblin":"001","baby-bat":"002","stone-crab":"002","forest-spider":["003","003"],"sand-mummy":"004","snow-yeti":"004","swamp-ogre":"005","skeleton-knight":"005","magma-golem":"006","pirate-ghost":["007","007"],"toxic-mushroom":"008","cyber-mech":"008","shadow-ninja":"009","ice-giant":"010","thunder-griffin":"011","lava-minotaur":"012","kraken-boss":"013","fire-dragon":"013","frost-wyrm":"014","obsidian-titan":["015","015"],"dark-phoenix":"016","crystal-hydra":"017","void-demon":"018","ender-overlord":["019","020"],"solar-emperor":["021","022"],"abyssal-leviathan":"023","mech-godzilla":"024","cosmic-kraken":"025","lich-king":["025","026"],"candy-slime":"026","moss-cub":"027","bubble-frog":"027","acorn-imp":"027","dust-bunny":"028","pebble-pup":"028","leaf-bug":"029","honey-bee-bot":"029","cloud-puff":"030","carrot-sprite":"030","berry-ghost":"030","mud-turtle":"031","spark-moth":"031","snow-ball":"032","bamboo-panda":"032","coral-crab":"033","lantern-ghost":"033","cactus-guard":"034","clay-warrior":"034","wave-jelly":"035","rust-bot":"035","amber-worm":"036","fog-owl":"036","berry-bear":"036","gear-spider":"037","lotus-spirit":"037","ice-penguin":"038","copper-slime":"038","neon-fox":"039","storm-hawk":"039","jade-serpent":"040","prism-golem":"040","iron-boar":"041","shadow-eye":"041","samurai-bot":"042","vortex-shark":["042","043"],"amber-scorpion":"044","frost-knight":"044","flame-djinn":"045","laser-beetle":"045","echo-dragon":"046","crystal-witch":"046","thunder-tiger":"047","emerald-dragon":"048","ruby-golem":"049","comet-wolf":"049","omega-mech":"050","shadow-hydra":"050","solar-griffin":"051","abyss-knight":"051","magma-wyvern":"052","aurora-spirit":"052","titan-eye":"053","diamond-crusher":"053","sand-pharaoh":"054","plasma-shark":"054","galaxy-dragon":"055","nova-titan":"055","chrono-king":"056","void-empress":"056","rainbow-phoenix":"057","infinity-mech":"058","celestial-eye":"059","prism-leviathan":"060","crimson-lord":"060","crystal-monarch":"061","eclipse-wolf":"061","cyber-overlord":"062","storm-emperor":"063","origin-boss":"063"};
window.monsterImageData=function(id){
  const d=window.MONSTER_IMAGE_DATA||{};
  if(d[id])return d[id];
  if(d[id+'#1']&&d[id+'#2'])return d[id+'#1']+d[id+'#2'];
  return null;
};
(function(){
  const loading={}; const loaded={};
  function swapImgs(){
    document.querySelectorAll('img').forEach(function(img){
      const src=img.getAttribute('src')||'';
      const mm=src.match(/#monster:([a-z0-9-]+)/);
      const d3=mm&&window.monsterImageData(mm[1]);
      if(d3)img.src='data:image/webp;base64,'+d3;
    });
  }
  /* v252：Promise 化（去重、逾時/失敗 resolve 不 reject，loading 畫面不會卡死；失敗可重試） */
  window.loadMonsterChunkNum=function(c){
    if(loaded[c])return Promise.resolve(true);
    if(loading[c])return loading[c];
    loading[c]=new Promise(function(resolve){
      let done=false;
      const s=document.createElement('script');
      const timer=setTimeout(()=>finish(false),10000);
      function finish(ok){if(done)return;done=true;clearTimeout(timer);resolve(ok);}
      s.src='js/monsters-'+c+'.js?v=252';
      s.onload=function(){finish(true);};
      s.onerror=function(){finish(false);};
      document.head.appendChild(s);
    }).then(function(ok){
      delete loading[c];
      if(ok){loaded[c]=1;swapImgs();}
      return ok;
    });
    return loading[c];
  };
  window.monsterChunkLoaded=function(c){return !!loaded[c];};
  window.loadMonsterChunk=function(id){
    const n=window.MONSTER_CHUNK&&window.MONSTER_CHUNK[id];
    if(!n)return Promise.resolve(false);
    return Promise.all([].concat(n).map(c=>window.loadMonsterChunkNum(c)))
      .then(rs=>rs.every(Boolean));
  };
})();
