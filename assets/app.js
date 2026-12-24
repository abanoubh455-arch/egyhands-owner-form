(function(){
  'use strict';
  var KEY='egyhands-owner-form-v1';
  var form=document.getElementById('f');
  var st=document.getElementById('st');
  var sv=document.getElementById('sv');
  var REQUIRED_GROUPS=['pay'];

  function show(kind,msg){st.className='status '+kind;st.textContent=msg;}

  function valueOf(q){
    var parts=[];
    var els=q.querySelectorAll('input,textarea,select');
    var times=[];
    els.forEach(function(el){
      if(el.type==='radio'){ if(el.checked) parts.push(el.value); return; }
      if(el.type==='checkbox'){ if(el.checked) parts.push(el.value); return; }
      var v=(el.value||'').trim(); if(!v) return;
      if(el.type==='time'){ times.push(v); return; }
      if(el.dataset.l){ parts.push(el.dataset.l+': '+v); return; }
      parts.push(v);
    });
    if(times.length===2) parts.push('من '+times[0]+' لحد '+times[1]);
    else if(times.length===1) parts.push(times[0]);
    return parts.join(' · ');
  }

  function collect(){
    var out={submitted_at:new Date().toISOString(),form:'EgyHands Bazaar – Owner questions (ASCEND)',answers:[]};
    document.querySelectorAll('section[data-sec]').forEach(function(sec){
      sec.querySelectorAll('.q[data-q]').forEach(function(q){
        out.answers.push({section:sec.dataset.sec,question:q.dataset.q,answer:valueOf(q)});
      });
    });
    return out;
  }

  function asText(d){
    var lines=['EgyHands Bazaar · إجابات صاحب البازار لـ ASCEND',''];
    var last='';
    d.answers.forEach(function(a){
      if(a.section!==last){ lines.push('','■ '+a.section); last=a.section; }
      lines.push('- '+a.question+': '+(a.answer||'—'));
    });
    lines.push('','التاريخ: '+new Date().toLocaleString('ar-EG'));
    return lines.join('\n');
  }

  function save(){
    var data={};
    form.querySelectorAll('input,textarea').forEach(function(el){
      if(!el.name) return;
      if(el.type==='radio'||el.type==='checkbox'){ if(el.checked){ (data[el.name]=data[el.name]||[]).push(el.value); } }
      else if(el.value) data[el.name]=el.value;
    });
    try{ localStorage.setItem(KEY,JSON.stringify(data)); sv.textContent='إجاباتك متحفظة على الجهاز ده.'; }catch(e){}
  }
  function restore(){
    var raw; try{ raw=localStorage.getItem(KEY); }catch(e){}
    if(!raw) return;
    var data; try{ data=JSON.parse(raw); }catch(e){ return; }
    form.querySelectorAll('input,textarea').forEach(function(el){
      if(!el.name||!(el.name in data)) return;
      var v=data[el.name];
      if(el.type==='radio'||el.type==='checkbox') el.checked=Array.isArray(v)&&v.indexOf(el.value)>-1;
      else el.value=v;
    });
    sv.textContent='رجعنالك الإجابات اللي كنت كتبتها قبل كده.';
  }

  function missing(){
    var miss=[];
    form.querySelectorAll('[required]').forEach(function(el){
      if(el.type==='radio'){
        if(!form.querySelector('input[name="'+el.name+'"]:checked')) miss.push(el.closest('.q'));
      } else if(!(el.value||'').trim()) miss.push(el.closest('.q'));
    });
    REQUIRED_GROUPS.forEach(function(n){
      var any=form.querySelector('input[name="'+n+'"]:checked')||(form.querySelector('input[name="'+n+'other"]')||{}).value;
      if(!any) miss.push(form.querySelector('input[name="'+n+'"]').closest('.q'));
    });
    return miss.filter(function(q,i,a){return q&&a.indexOf(q)===i;});
  }

  function download(){
    var d=collect();
    var blob=new Blob(['\ufeff'+asText(d)],{type:'text/plain;charset=utf-8'});
    var a=document.createElement('a');
    a.href=URL.createObjectURL(blob);
    a.download='EgyHands-owner-answers.txt';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){URL.revokeObjectURL(a.href);},2000);
  }
  function copy(){
    var t=asText(collect());
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(t).then(function(){show('ok','اتنسخت. ابعتها لفريق ASCEND على واتساب.');},fallbackCopy);
    } else fallbackCopy();
    function fallbackCopy(){
      var ta=document.createElement('textarea'); ta.value=t; document.body.appendChild(ta); ta.select();
      try{ document.execCommand('copy'); show('ok','اتنسخت. ابعتها لفريق ASCEND على واتساب.'); }catch(e){ show('bad','النسخ ما اشتغلش على الجهاز ده. استخدم «حمّل إجاباتك».'); }
      ta.remove();
    }
  }

  form.addEventListener('input',save);
  form.addEventListener('change',save);
  document.getElementById('dl').addEventListener('click',download);
  document.getElementById('cp').addEventListener('click',copy);
  document.getElementById('pr').addEventListener('click',function(){window.print();});

  form.addEventListener('submit',function(e){
    e.preventDefault();
    document.querySelectorAll('.q.err').forEach(function(q){q.classList.remove('err');q.style.outline='';});
    var miss=missing();
    if(miss.length){
      miss.forEach(function(q){q.classList.add('err');q.style.outline='2px solid #A3322B';q.style.outlineOffset='6px';q.style.borderRadius='6px';});
      miss[0].scrollIntoView({behavior:'smooth',block:'center'});
      show('bad',(miss.length===1?'فيه سؤال مطلوب لسه ما اتملاش':'فيه أسئلة مطلوبة لسه ما اتملتش (عددها '+miss.length+')')+'، ومتعلّمة بالأحمر.');
      return;
    }
    var endpoint=(window.FORM_ENDPOINT||'').trim();
    if(!endpoint){
      download();
      show('info','الإرسال المباشر لسه مش متفعل. نزّلنالك ملف بإجاباتك، ابعته لفريق ASCEND على واتساب (أو استخدم «انسخ الإجابات»).');
      return;
    }
    var btn=document.getElementById('send'); btn.disabled=true; btn.textContent='بيتبعت...';
    var d=collect(); d.text=asText(d);
    fetch(endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(d)})
      .then(function(r){return r.text();})
      .then(function(t){
        if(t!=='ok') throw new Error(t);
        show('ok','وصلتنا إجاباتك. شكرًا! فريق ASCEND هيراجعها ويرجعلك.');
        btn.textContent='اتبعتت ✓';
      })
      .catch(function(){
        btn.disabled=false; btn.textContent='ابعت الإجابات لـ ASCEND';
        show('bad','الإرسال ما نجحش (ممكن النت). إجاباتك متحفظة، جرّب تاني أو حمّل الملف وابعته على واتساب.');
      });
  });

  restore();
})();
