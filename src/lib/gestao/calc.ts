/* eslint-disable @typescript-eslint/no-explicit-any, prefer-const */
// Gestão 2027 — cálculo de Orçamento, Meta e Realizado (puro, sem acesso a dados).
type R = Record<string, any>;
export const BONUS_PCT = 0.15; // Erich: 15% do lucro acima do orçamento
export const ORDEM = ['campos','amauri','mamma','nami','bambam','casa_amauri','catering','properties','empreendimentos','holding'];
export const MESES = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
function num(v: any): number | null{ if(v===null||v===undefined||v==='') return null; let n=Number(String(v).replace(',','.')); return isFinite(n)?n:null; }
function n0(v: any): number{ let n=num(v); return n===null?0:n; }

export function planoFn(base: R[], prem: R[], outras: R[], inic: R[], real: R[]): R[]{
  let P: R={}; (prem||[]).forEach(function(p: any){ P[p.id]=p; });
  let RM: R={}; (real||[]).forEach(function(r: any){ RM[r.ent+'_'+Number(r.mes)]=r; });
  let I=(inic||[]).filter(function(i: any){ return i.ent && num(i.valor_mes)!==null; });
  function inicVal(ent: string,m: number){ let s=0; I.forEach(function(i: any){ if(i.ent===ent && m>=n0(i.inicio||1) && m<=n0(i.fim||12)) s+=n0(i.valor_mes); }); return s; }
  let dir: R={}, rec: R={}; (base||[]).forEach(function(b: any){ let k=b.ent; (dir[k]=dir[k]||[])[Number(b.mes)-1]=b; rec[k]=(rec[k]||0)+n0(b.receita); });
  let out: R[]=[];
  ORDEM.forEach(function(ent: any){
    let p=P[ent]; if(!p) return;
    let tipo=p.tipo, caixa0=n0(p.caixa_inicial), co=caixa0, cm=caixa0, cr=caixa0, realOk=true;
    for(let m=1;m<=12;m++){
      let r: R={ent:ent,nome:p.nome,tipo:tipo,mes:m,mes_nome:MESES[m-1]};
      if(tipo==='rest'||tipo==='evento'){
        let b=dir[ent][m-1], f=n0(p.orc_receita)/rec[ent], g=1+n0(p.meta_rec_pct)/100;
        let rO=n0(b.receita)*f, rM=rO*g, pc=function(k: string){ return b.receita? n0(b[k])/n0(b.receita):0; };
        let desp=pc('mkt')+pc('estrutura')+pc('fixas')+pc('fin');
        r.orc_rec=rO; r.orc_cmv=rO*pc('cmv'); r.orc_cmo=rO*pc('cmo'); r.orc_imp=rO*pc('impostos'); r.orc_desp=rO*desp; r.orc_ir=rO*pc('ir');
        r.meta_rec=rM; r.meta_cmv=rM*(pc('cmv')-n0(p.cmv_pp)/100); r.meta_cmo=rM*(pc('cmo')-n0(p.cmo_pp)/100); r.meta_imp=rM*(pc('impostos')-n0(p.imp_pp)/100); r.meta_desp=rM*(desp-n0(p.desp_pp)/100); r.meta_ir=rM*pc('ir');
        r.orc_ll=r.orc_rec-r.orc_cmv-r.orc_cmo-r.orc_imp-r.orc_desp-r.orc_ir;
        let ini=inicVal(ent,m);
        r.meta_ll=r.meta_rec-r.meta_cmv-r.meta_cmo-r.meta_imp-r.meta_desp-r.meta_ir+ini;
        r.inic=ini;
        let inv=n0(b.capex)+n0(b.amort)-n0(b.emprest);
        r.invest=inv; r.orc_fcl=r.orc_ll-inv; r.meta_fcl=r.meta_ll-inv;
        // pontes (R$ de lucro): volume e alavancas
        r.lv_volume=(rM-rO)*(r.orc_rec? r.orc_ll/r.orc_rec:0);
        r.lv_cmv=rM*n0(p.cmv_pp)/100; r.lv_cmo=rM*n0(p.cmo_pp)/100; r.lv_imp=rM*n0(p.imp_pp)/100; r.lv_desp=rM*n0(p.desp_pp)/100;
        r.rec_26=b.receita_26==null?null:Number(b.receita_26); r.ll_26=b.lucro_26==null?null:Number(b.lucro_26);
      } else if(tipo==='holding'){
        r.orc_rec=0; r.meta_rec=0; r.orc_ll=0; r.inic=inicVal(ent,m); r.meta_ll=r.inic; r.orc_fcl=0; r.meta_fcl=r.inic;
      } else {
        let lines=(outras||[]).filter(function(o: any){ return o.ent===ent && Number(o.mes)===m; });
        let res=0, recv=0; lines.forEach(function(o: any){ res+=n0(o.valor); if(o.linha==='Aluguéis e receitas') recv+=n0(o.valor); });
        r.inic=inicVal(ent,m);
        r.orc_rec=recv; r.meta_rec=recv+Math.max(0,r.inic); r.orc_ll=res; r.meta_ll=res+r.inic; r.orc_fcl=res; r.meta_fcl=res+r.inic;
      }
      co+=r.orc_fcl; cm+=r.meta_fcl; r.orc_caixa=co; r.meta_caixa=cm; r.caixa_ini=caixa0;
      let x=RM[ent+'_'+m];
      if(x && num(x.receita)!==null){
        r.real_rec=n0(x.receita);
        if(tipo==='rest'||tipo==='evento'){
          r.real_cmv=num(x.cmv); r.real_cmo=num(x.cmo); r.real_imp=num(x.impostos); r.real_desp=num(x.despesas); r.real_ir=num(x.ir);
        }
        r.real_ll= num(x.resultado)!==null? num(x.resultado) : r.real_rec-n0(x.cmv)-n0(x.cmo)-n0(x.impostos)-n0(x.despesas)-n0(x.ir);
        r.real_fcl=r.real_ll-n0(x.invest);
        if(realOk){ cr+=r.real_fcl; }
        r.real_caixa = num(x.caixa_final)!==null? num(x.caixa_final) : (realOk? cr : null);
        if(num(x.caixa_final)!==null){ cr=n0(x.caixa_final); }
      } else { realOk=false; r.real_rec=null; r.real_ll=null; r.real_fcl=null; r.real_caixa=null; }
      out.push(r);
    }
  });
  return out;
}

export function entsFn(plano: R[], prem: R[]): R[]{
  let P: R={}; (prem||[]).forEach(function(p: any){ P[p.id]=p; });
  let by: R={}; (plano||[]).forEach(function(r: any){ (by[r.ent]=by[r.ent]||[]).push(r); });
  let out: R[]=[];
  ORDEM.forEach(function(ent: any){
    let rs=by[ent]; if(!rs) return; let p=P[ent]||{};
    let s=function(k: string,f?: any){ return rs.filter(f||function(){return true;}).reduce(function(a: any,r: any){ return a+(r[k]||0); },0); };
    let rr=rs.filter(function(r: any){ return r.real_rec!==null; }), has=function(r: any){ return r.real_rec!==null; };
    let o: R={ent:ent,nome:rs[0].nome,tipo:rs[0].tipo,dono:p.dono||'',
      orc_rec:s('orc_rec'),meta_rec:s('meta_rec'),orc_ll:s('orc_ll'),meta_ll:s('meta_ll'),orc_fcl:s('orc_fcl'),meta_fcl:s('meta_fcl'),
      caixa_ini:rs[0].caixa_ini,orc_caixa_dez:rs[11].orc_caixa,meta_caixa_dez:rs[11].meta_caixa,
      n_real:rr.length, real_rec:rr.length?s('real_rec',has):null, real_ll:rr.length?s('real_ll',has):null,
      orc_rec_ytd:s('orc_rec',has), meta_rec_ytd:s('meta_rec',has), orc_ll_ytd:s('orc_ll',has), meta_ll_ytd:s('meta_ll',has),
      lv_volume:s('lv_volume'),lv_cmv:s('lv_cmv'),lv_cmo:s('lv_cmo'),lv_imp:s('lv_imp'),lv_desp:s('lv_desp'),inic:s('inic'),
      rec_26:s('rec_26'),ll_26:s('ll_26')};
    let mo=rs.reduce(function(a: any,r: any){ return r.orc_caixa<a.orc_caixa?r:a; },rs[0]), mm=rs.reduce(function(a: any,r: any){ return r.meta_caixa<a.meta_caixa?r:a; },rs[0]);
    o.orc_caixa_min=mo.orc_caixa; o.orc_caixa_min_mes=mo.mes_nome; o.meta_caixa_min=mm.meta_caixa; o.meta_caixa_min_mes=mm.mes_nome;
    o.orc_mll=o.orc_rec? o.orc_ll/o.orc_rec:null; o.meta_mll=o.meta_rec? o.meta_ll/o.meta_rec:null;
    o.ating_rec = o.real_rec!==null && o.meta_rec_ytd? o.real_rec/o.meta_rec_ytd : null;
    o.ating_ll = o.real_ll!==null && o.meta_ll_ytd? o.real_ll/o.meta_ll_ytd : null;
    let bon=(o.tipo==='rest'||o.tipo==='evento');
    o.bonus_meta = bon? BONUS_PCT*Math.max(0,o.meta_ll-o.orc_ll) : null;
    o.bonus_real = bon && o.real_ll!==null? BONUS_PCT*Math.max(0,o.real_ll-o.orc_ll_ytd) : null;
    out.push(o);
  });
  return out;
}

export function grupoFn(plano: R[]): R[]{
  let out: R[]=[];
  for(let m=1;m<=12;m++){
    let rs=(plano||[]).filter(function(r: any){ return r.mes===m; });
    let s=function(k: string,f?: any){ return rs.filter(f||function(){return true;}).reduce(function(a: any,r: any){ return a+(r[k]||0); },0); };
    let rest=function(r: any){ return r.tipo==='rest'||r.tipo==='evento'; };
    let allReal=rs.length>0 && rs.every(function(r: any){ return r.tipo==='holding' || r.real_caixa!==null; });
    let elim = rs.some(function(r: any){return r.ent==='properties';}) && rs.some(function(r: any){return r.ent==='campos';}) ? 120000 : 0;
    out.push({mes:m,mes_nome:MESES[m-1],
      orc_rec_rest:s('orc_rec',rest),meta_rec_rest:s('meta_rec',rest),
      real_rec_rest: rs.filter(rest).every(function(r: any){return r.real_rec!==null;})? s('real_rec',rest):null,
      orc_rec_grupo:s('orc_rec')-elim, meta_rec_grupo:s('meta_rec')-elim,
      orc_ll_rest:s('orc_ll',rest),meta_ll_rest:s('meta_ll',rest),
      orc_fcl:s('orc_fcl'),meta_fcl:s('meta_fcl'),
      orc_caixa:s('orc_caixa'),meta_caixa:s('meta_caixa'),
      real_caixa: allReal? rs.reduce(function(a: any,r: any){ return a+(r.tipo==='holding'? (r.real_caixa!==null?r.real_caixa:r.caixa_ini) : r.real_caixa); },0):null});
  }
  return out;
}

export function kpiFn(ents: R[], grupo: R[]): R[]{
  let s=function(k: string,f?: any){ return (ents||[]).filter(f||function(){return true;}).reduce(function(a: any,r: any){ return a+(r[k]||0); },0); };
  let rest=function(r: any){ return r.tipo==='rest'||r.tipo==='evento'; };
  let g=grupo||[]; if(!g.length) return [];
  let mo=g.reduce(function(a: any,r: any){ return r.orc_caixa<a.orc_caixa?r:a; },g[0]), mm=g.reduce(function(a: any,r: any){ return r.meta_caixa<a.meta_caixa?r:a; },g[0]);
  let reals=(ents||[]).filter(function(e: any){ return rest(e) && e.n_real>0; });
  return [{
    orc_rec_rest:s('orc_rec',rest), meta_rec_rest:s('meta_rec',rest),
    orc_rec_grupo:g.reduce(function(a: any,r: any){return a+r.orc_rec_grupo;},0), meta_rec_grupo:g.reduce(function(a: any,r: any){return a+r.meta_rec_grupo;},0),
    orc_ll_rest:s('orc_ll',rest), meta_ll_rest:s('meta_ll',rest),
    orc_mll_rest:s('orc_ll',rest)/s('orc_rec',rest), meta_mll_rest:s('meta_ll',rest)/s('meta_rec',rest),
    orc_res_outras:s('orc_ll',function(e: any){return e.tipo==='prop'||e.tipo==='emp';}), meta_res_outras:s('meta_ll',function(e: any){return e.tipo==='prop'||e.tipo==='emp';}),
    caixa_ini:s('caixa_ini'), orc_caixa_dez:g[11].orc_caixa, meta_caixa_dez:g[11].meta_caixa,
    orc_caixa_min:mo.orc_caixa, orc_caixa_min_mes:mo.mes_nome, meta_caixa_min:mm.meta_caixa, meta_caixa_min_mes:mm.mes_nome,
    bonus_meta:s('bonus_meta',rest), bonus_real: reals.length? s('bonus_real',rest):null,
    real_rec_rest: reals.length? reals.reduce(function(a: any,e: any){return a+e.real_rec;},0):null,
    meta_rec_ytd: reals.length? reals.reduce(function(a: any,e: any){return a+e.meta_rec_ytd;},0):null,
    rec_26:s('rec_26',rest), ll_26:s('ll_26',rest),
    lv_imp:s('lv_imp'), inic:s('inic')
  }];
}

export function mondayOf(d: Date): Date{ let x=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())); let w=(x.getUTCDay()+6)%7; x.setUTCDate(x.getUTCDate()-w); return x; }
export function iso(d: Date): string{ return d.toISOString().slice(0,10); }
export function semanasFn(plano: R[], sem: R[]): R[]{
  let S: R={}; (sem||[]).forEach(function(s: any){ S[s.ent+'_'+s.semana]=s; });
  let by: R={}; (plano||[]).forEach(function(r: any){ if(r.tipo==='rest'||r.tipo==='evento') (by[r.ent]=by[r.ent]||[])[r.mes-1]=r; });
  let out: R[]=[], start=mondayOf(new Date(Date.UTC(2027,0,1)));
  Object.keys(by).forEach(function(ent: any){
    for(let w=0;w<53;w++){
      let d0=new Date(start.getTime()+w*7*864e5); if(d0.getUTCFullYear()>2027) break;
      let o=0,mt=0,days=0,mes=null;
      for(let i=0;i<7;i++){ let d=new Date(d0.getTime()+i*864e5); if(d.getUTCFullYear()!==2027) continue;
        let m=d.getUTCMonth(), dim=new Date(Date.UTC(2027,m+1,0)).getUTCDate(), r=by[ent][m];
        o+=r.orc_rec/dim; mt+=r.meta_rec/dim; days++; if(mes===null||i===3) mes=m+1; }
      let k=iso(d0), x=S[ent+'_'+k];
      let dd=new Date(d0.getTime()+6*864e5);
      out.push({ent:ent,semana:k,rotulo:String(d0.getUTCDate()).padStart(2,'0')+'/'+String(d0.getUTCMonth()+1).padStart(2,'0')+'–'+String(dd.getUTCDate()).padStart(2,'0')+'/'+String(dd.getUTCMonth()+1).padStart(2,'0'),mes:mes,dias:days,orc_rec:o,meta_rec:mt,real_rec:x&&num(x.receita)!==null?num(x.receita):null});
    }
  });
  return out;
}
