/* 怪獸 3D 圖 base64 內嵌（push-files 只支援 UTF-8，單檔上限）：200 隻拆 145 個 chunk
   （js/monsters-001..145.js，每檔 <75KB）lazy 載入；超大圖 base64 切 #1/#2 兩段組裝。
   本檔只放 id→chunk 對照與載入器，getMonsterImgSrc 先回透明佔位、chunk 載入後自動換 3D 圖。 */
window.MONSTER_IMAGE_DATA={};
window.MONSTER_CHUNK={"slime":"001","goblin":"001","baby-bat":"002","stone-crab":"002","forest-spider":["003","003"],"sand-mummy":"004","snow-yeti":"004","swamp-ogre":"005","skeleton-knight":"005","magma-golem":"006","pirate-ghost":["007","007"],"toxic-mushroom":"008","cyber-mech":"008","shadow-ninja":"009","ice-giant":"010","thunder-griffin":"011","lava-minotaur":"012","kraken-boss":"013","fire-dragon":"013","frost-wyrm":"014","obsidian-titan":["015","015"],"dark-phoenix":"016","crystal-hydra":"017","void-demon":"018","ender-overlord":["019","020"],"solar-emperor":["021","022"],"abyssal-leviathan":"023","mech-godzilla":"024","cosmic-kraken":"025","lich-king":["025","026"],"candy-slime":"026","moss-cub":"027","bubble-frog":"027","acorn-imp":"027","dust-bunny":"028","pebble-pup":"028","leaf-bug":"029","honey-bee-bot":"029","cloud-puff":"030","carrot-sprite":"030","berry-ghost":"030","mud-turtle":"031","spark-moth":"031","snow-ball":"032","bamboo-panda":"032","coral-crab":"033","lantern-ghost":"033","cactus-guard":"034","clay-warrior":"034","wave-jelly":"035","rust-bot":"035","amber-worm":"036","fog-owl":"036","berry-bear":"036","gear-spider":"037","lotus-spirit":"037","ice-penguin":"038","copper-slime":"038","neon-fox":"039","storm-hawk":"039","jade-serpent":"040","prism-golem":"040","iron-boar":"041","shadow-eye":"041","samurai-bot":"042","vortex-shark":["042","043"],"amber-scorpion":"044","frost-knight":"044","flame-djinn":"045","laser-beetle":"045","echo-dragon":"046","crystal-witch":"046","thunder-tiger":"047","emerald-dragon":"048","ruby-golem":"049","comet-wolf":"049","omega-mech":"050","shadow-hydra":"050","solar-griffin":"051","abyss-knight":"051","magma-wyvern":"052","aurora-spirit":"052","titan-eye":"053","diamond-crusher":"053","sand-pharaoh":"054","plasma-shark":"054","galaxy-dragon":"055","nova-titan":"055","chrono-king":"056","void-empress":"056","rainbow-phoenix":"057","infinity-mech":"058","celestial-eye":"059","prism-leviathan":"060","crimson-lord":"060","crystal-monarch":"061","eclipse-wolf":"061","cyber-overlord":"062","storm-emperor":"063","origin-boss":"063","acorn-squirrel":"064","bookworm":"064","button-spider":"065","candy-crab":"066","cloud-sheep":"067","cupcake-imp":"067","donut-pig":"068","icecream-snail":"068","kite-bird":"069","lantern-moth":"069","marshmallow-bear":"070","mushroom-deer":"070","pancake-bunny":"071","pillow-cat":"071","puddle-slime":"072","rainboot-frog":"073","soap-bubble-fish":"073","socks-snake":"074","sprout-turtle":"074","teacup-ghost":"075","bamboo-samurai":"075","crystal-bat":"076","flame-fox":"076","frost-fox":"077","gear-golem":"078","golden-beetle":"079","jade-guardian":"080","lava-snail":"080","magnet-bot":"081","mist-wolf":"081","poison-frog":"082","sand-scorpion":"082","sapphire-owl":"083","shadow-cat":"083","spark-beetle":"084","stone-rhino":"084","thunder-mouse":"085","thunder-rhino":"085","vine-ape":"086","wind-eagle":["087","087"],"abyss-shark":"088","ancient-treant":"088","coral-octopus":"089","coral-queen":"090","emerald-mantis":"091","frost-mammoth":"092","golden-lion":"093","iron-mantis":"094","lava-phoenix":"095","magma-turtle":"096","moss-giant":"096","obsidian-wolf":"097","plasma-wolf":"098","ruby-scorpion":"099","shadow-samurai":"099","solar-phoenix":["100","100"],"storm-griffin":"101","tide-serpent":"102","venom-hydra":"103","void-spider":"104","abyss-dragon":"105","abyss-empress":"106","aurora-dragon":"107","aurora-queen":"108","celestial-dragon":"109","chrono-dragon":"110","crystal-dragon":["111","112"],"crystal-emperor":"113","diamond-dragon":["114","115"],"galaxy-whale":"116","inferno-titan":"117","lunar-goddess":"118","lunar-wolf":"118","magma-dragon":"119","obsidian-king":"120","plasma-titan":"120","shadow-reaper":"121","storm-leviathan":"122","thunder-emperor":"123","void-kraken":"124","celestial-titan":"125","chrono-goddess":"126","cosmos-titan":"127","creation-goddess":"128","crimson-phoenix":"129","destruction-demon":"130","eclipse-emperor":"131","emerald-emperor":"132","eternity-king":"133","frost-empress":"134","galaxy-emperor":"135","infinity-phoenix":"136","nova-phoenix":["137","138"],"origin-dragon":"139","prism-overlord":"140","quantum-mech":"141","solar-god":"142","starlight-empress":"143","void-overlord2":"144","final-boss":"145"};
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
