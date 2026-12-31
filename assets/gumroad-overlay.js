/* in-page Gumroad checkout: load the overlay only when a visitor shows intent, never on page load.
     Queued clicks fall back to direct navigation if blocked or slow. Gumroad's script restyles
     nothing by itself, but it appends its logo to each product link, so we remove that. */
  (function(){
    var links=Array.prototype.slice.call(document.querySelectorAll('a[href*="vamsipenmetsa.gumroad.com/l/"]'));
    if(!links.length)return;
    var state="idle",queue=null,timer=null;
    function strip(){document.querySelectorAll("a .logo-full").forEach(function(l){l.remove()})}
    function load(){
      if(state!=="idle")return;
      state="loading";
      var sc=document.createElement("script");
      sc.src="https://gumroad.com/js/gumroad.js";
      sc.async=true;
      // gumroad.js loads another bundle. Its own load event is too early.
      // The bundle adds a logo after binding the product click handler.
      var ready = new MutationObserver(function () {
        if (!links.every(function (a) { return a.querySelector('.logo-full'); })) return;
        ready.disconnect();
        strip();
        state = 'ready';
        if (queue) {
          var pending = queue;
          queue = null;
          clearTimeout(timer);
          pending.click();
        }
      });
      links.forEach(function(a){ready.observe(a,{childList:true})});
      sc.onerror=function(){
        ready.disconnect();state="failed";
        if(queue){var h=queue.href;queue=null;clearTimeout(timer);window.location.assign(h)}
      };
      document.head.appendChild(sc);
    }
    ["pointerenter","focusin","touchstart"].forEach(function(ev){
      links.forEach(function(a){a.addEventListener(ev,load,{once:true,passive:true})});
    });
    links.forEach(function(a){
      a.addEventListener("click",function(e){
        if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
        if(state==="ready"||state==="failed")return;
        e.preventDefault();e.stopImmediatePropagation();
        queue=a;
        load();
        clearTimeout(timer);
        timer=setTimeout(function(){
          if(queue){var h=queue.href;queue=null;state="failed";window.location.assign(h)}
        },4500);
      });
    });

  })();
