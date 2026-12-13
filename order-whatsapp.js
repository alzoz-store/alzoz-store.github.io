/* Shared order drafts. No customer details leave the page until the buyer opens WhatsApp. */
var ALZOZOrder = (function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const base = 'https://wa.me/201559110289?text=';
  const confirm = 'لتأكيد الطلب: ابعتولي التصميم النهائي والإجمالي شامل الشحن لو فيه، وطريقة الاستلام ومدة التنفيذ. بعد موافقتي ابعتولي رقم مرجعي للطلب أقدر أتابع بيه.';
  const garment = k => k === 'tee' || k === 'hoodie';
  const colourList = ['أبيض','أزرق','أسود','رمادي','أحمر غامق','زيتوني'];
  const selectedColour = card => card?.querySelector('.gspin__sw.on')?.getAttribute('aria-label') || '';
  const pathKind = node => ({'c-tees':'tee','c-hoodies':'hoodie','c-mugs':'mug','c-laser':'engrave'}[node?.id] || '');
  const str = value => String(value || '').replace(/\s+/g,' ').trim();

  function options(box,k,defaults={}) {
    box.replaceChildren();
    const fields = {};
    function field(key,label,values,initial='',placeholder='') {
      const container = document.createElement('label');
      container.append(document.createTextNode(label));
      const el = document.createElement(values ? 'select' : 'input');
      el.name=key; el.id=box.id+'-'+key;
      if(values) for(const value of values) el.add(new Option(value || 'اختار',value));
      else if (key==='qty') { el.type='number'; el.min='1'; el.step='1'; el.inputMode='numeric'; el.required=true; }
      else {el.maxLength=60; el.placeholder=placeholder;}
      el.value=defaults[key] || initial; fields[key]=el;
      container.append(el); box.append(container);
    }
    field('size','المقاس',null,'',garment(k)?'مثال: L':'لو ينطبق');
    field('colour','لون المنتج',garment(k)?['',...colourList]:null,'','لو ينطبق');
    field('place','مكان الطباعة أو الحفر',garment(k)?['',...(k==='tee'?['قدام','الضهر']:['الصدر','الضهر']),'مكان تاني نتفق عليه']:null,'',k==='engrave'||k==='box'?'مثال: على الغطا':'مثال: على الوش');
    field('qty','الكمية',null,'1');
    field('method','طريقة الاستلام',['','توصيل','استلام من الورشة']);
    return fields;
  }
  const val = (fields,key) => str(fields[key]?.value);
  function draft(product,f,extra=[]) {
    const labels = {size:'المقاس',colour:'لون المنتج',place:'مكان الطباعة أو الحفر',qty:'الكمية',method:'طريقة الاستلام'};
    const lines = ['أهلاً، عايز أطلب:', product ? 'المنتج: '+product : '', ...extra,
      ...Object.keys(labels).map(k=>val(f,k)?labels[k]+': '+val(f,k):'')];
    return base + encodeURIComponent(lines.filter(Boolean).join('\n')+'\n\n'+confirm);
  }
  function bind(link,box,read,fields) {
    function update() { const d=read(); link.href=draft(d.name,fields(),d.extra); }
    box.addEventListener('input',update); box.addEventListener('change',update);
    link.addEventListener('click',e=>{
      const qty=fields().qty;
      if(qty && !qty.reportValidity()) {e.preventDefault(); return;}
      update();
    });
    return update;
  }
  const quick = $('orderForm');
  const quickFields = options($('quickOptions'),'');
  const quickUpdate = bind($('oSend'),quick,()=>({name:str($('oItem').value),extra:[['oName','الاسم'],['oPhone','الموبايل']].map(([id,label])=>str($(id).value)?label+': '+str($(id).value):'').filter(Boolean)}),()=>quickFields);
  quick.addEventListener('submit',e=>{e.preventDefault(); $('oSend').click();});
  quickUpdate();

  const pick=$('orderPick');
  let cardName='', cardExtra=[], cardFields={}, cardTrigger;
  const memory=new WeakMap();
  const pickUpdate=bind($('pickWa'),$('pickOptions'),()=>({name:cardName,extra:cardExtra}),()=>cardFields);
  pick.addEventListener('close',()=>{if(cardTrigger){memory.set(cardTrigger,Object.fromEntries(Object.keys(cardFields).map(k=>[k,val(cardFields,k)])));cardTrigger.focus({preventScroll:true});}});
  $('pickWa').addEventListener('click',e=>{if(!e.defaultPrevented)pick.close();});
  $('pickClose').addEventListener('click',()=>pick.close());
  pick.querySelector('form').addEventListener('submit',e=>{e.preventDefault();$('pickWa').click();});
  $('pickWa').target='_blank'; $('pickWa').rel='noopener';
  document.addEventListener('click',e=>{
    const target=e.target.closest('a.item,#galOrder');
    if(!target || !pick.showModal || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const card=target.closest('.cat');
    cardName=str(target.querySelector('.item__n')?.textContent || $('galOrderName').textContent);
    cardExtra=[];
    if(target.id==='galOrder') {
      const original = new URL(target.href).searchParams.get('text')||'';
      const imageId = original.match(/تصميم رقم [0-9]+/);
      if(imageId) cardExtra.push('مرجع التصميم: '+imageId[0]);
    }
    const remembered=memory.get(target)||{};
    cardFields=options($('pickOptions'),pathKind(card),{...remembered,colour:selectedColour(card)||remembered.colour});
    cardTrigger=target;
    $('pickProduct').textContent=cardName;
    pickUpdate(); e.preventDefault(); pick.showModal();
  });

  function custom(link,read) {
    const box=$('customOptions'); let fields={}, current;
    const update=bind(link,box,read,()=>fields);
    return { update, product(k) {
      if(k===current)return;
      const shared={qty:val(fields,'qty'),method:val(fields,'method')};
      fields=options(box,k,shared); current=k;
      if(garment(k)) {const help=document.createElement('div');help.className='order-preview-help';help.style.gridColumn='1/-1';help.textContent='لون المنتج ومكان الطباعة اختيارات للطلب. الصورة للمعاينة على نموذج ثابت.';box.append(help);}
    }, prefill(c) {if(c){fields.colour.value=c;update();}} };
  }

  function preview(read) {
    const button=$('coSave'), status=$('coSaveStatus');
    if(!window.URL?.createObjectURL || !HTMLCanvasElement.prototype.toBlob || !('download' in document.createElement('a'))){button.hidden=true;return;}
    button.addEventListener('click',async()=>{
      button.disabled=true;
      try {
        const d=read(), {preview,image,layer,geo,ox,oy,rot}=d;
        if(!geo || !preview.clientWidth || !image.complete || !image.naturalWidth) throw Error('Preview not ready');
        if(document.fonts) await document.fonts.ready;
        const w=preview.clientWidth,h=preview.clientHeight, scale=2;
        const canvas=document.createElement('canvas'); canvas.width=w*scale;canvas.height=h*scale;
        const ctx=canvas.getContext('2d'); ctx.scale(scale,scale);
        ctx.fillStyle=getComputedStyle(preview).backgroundColor;ctx.fillRect(0,0,w,h);
        const fit=Math.min(w/image.naturalWidth,h/image.naturalHeight);
        const iw=image.naturalWidth*fit, ih=image.naturalHeight*fit;
        ctx.drawImage(image,(w-iw)/2,(h-ih)/2,iw,ih);
        if(!layer.hidden){
          const art=document.createElement('canvas');art.width=Math.ceil(geo.w*scale);art.height=Math.ceil(geo.h*scale);
          const a=art.getContext('2d'); a.scale(scale,scale);a.translate(geo.w/2+ox,geo.h/2+oy);a.rotate(rot*Math.PI/180);
          const lw=layer.offsetWidth, lh=layer.offsetHeight;
          if(layer instanceof HTMLImageElement){if(!layer.naturalWidth)throw Error('Design not ready');a.drawImage(layer,-lw/2,-lh/2,lw,lh);}
          else {
            const cs=getComputedStyle(layer);a.font=`${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;a.direction=/[\u0590-\u08ff]/.test(layer.textContent)?'rtl':'ltr';a.textAlign='center';a.textBaseline='middle';a.fillStyle=cs.color;
            const text=layer.textContent||'', lines=[]; let line='';
            for(const token of text.split(/\s+/)){if(line && cs.whiteSpace!=='nowrap'&&a.measureText(line+' '+token).width>lw){lines.push(line);line=token;}else line+=(line?' ':'')+token;}
            lines.push(line);
            const leading=parseFloat(cs.lineHeight)||parseFloat(cs.fontSize)*1.18;
            lines.forEach((l,i)=>a.fillText(l,0,-lh/2+(i+.5)*leading));
            if(layer.classList.contains('co-tx--rule')){const r=getComputedStyle(layer,'::after');a.fillRect(-lw*.31,-lh/2+lines.length*leading+parseFloat(r.marginTop),lw*.62,parseFloat(r.height));}
          }
          const [m0,m1,m2,m3,m4,m5,m6,m7]=geo.M;
          const map=([x,y])=>{const z=m6*x+m7*y+1;return [(m0*x+m1*y+m2)/z,(m3*x+m4*y+m5)/z];};
          function triangle(p,q,r) {
            const [u,v,z]=[p,q,r].map(map);
            const px=q[0]-p[0],py=q[1]-p[1],qx=r[0]-p[0],qy=r[1]-p[1],det=px*qy-py*qx;
            const [vx,vy]=[v[0]-u[0],v[1]-u[1]], [zx,zy]=[z[0]-u[0],z[1]-u[1]];
            const xx=(vx*qy-zx*py)/det, xy=(vy*qy-zy*py)/det, yx=(zx*px-vx*qx)/det, yy=(zy*px-vy*qx)/det;
            ctx.save();ctx.beginPath();ctx.moveTo(...u);ctx.lineTo(...v);ctx.lineTo(...z);ctx.closePath();ctx.clip();ctx.transform(xx,xy,yx,yy,u[0]-xx*p[0]-yx*p[1],u[1]-xy*p[0]-yy*p[1]);ctx.drawImage(art,0,0,geo.w,geo.h);ctx.restore();
          }
          if(Math.abs(m6)<1e-8&&Math.abs(m7)<1e-8){ctx.save();ctx.transform(m0,m3,m1,m4,m2,m5);ctx.drawImage(art,0,0,geo.w,geo.h);ctx.restore();}
          else {const n=14;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const x0=x*geo.w/n,x1=(x+1)*geo.w/n,y0=y*geo.h/n,y1=(y+1)*geo.h/n;const p=[x0,y0],q=[x1,y0],r=[x1,y1],s=[x0,y1];triangle(p,q,r);triangle(p,r,s);}}
        }
        const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));if(!blob)throw Error('No preview');
        const download=document.createElement('a');download.href=URL.createObjectURL(blob);download.download='alzoz-preview.png';document.body.append(download);download.click();download.remove();setTimeout(()=>URL.revokeObjectURL(download.href),30000);
        status.textContent='راجع التنزيلات لصورة المعاينة.';
      } catch (_) {status.textContent='الحفظ مش متاح دلوقتي. خد لقطة شاشة وارفقها في الشات.';}
      finally {button.disabled=false;}
    });
  }

  return {custom,preview,selectedColour};
})();
