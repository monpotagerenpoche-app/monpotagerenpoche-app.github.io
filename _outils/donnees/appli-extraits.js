/* Extraits de web/src/template.html (appli Mon Potager en poche) : lecture des périodes, comme dans l'appli. */
var JETONS = [["janv",1],["févr",2],["fevr",2],["mars",3],["avr",4],["mai",5],["juin",6],["juil",7],["août",8],["aout",8],["sept",9],["oct",10],["nov",11],["déc",12],["dec",12]];
function moisDe(txt){
  const s = new Set(); if(!txt || txt === "—") return s;
  // mentions propres au Sud : « Mai–Juin (Sud) » ne vaut que dans le Sud ; « Févr–Mars (Oct–Nov dans le Sud) » ajoute Oct–Nov dans le Sud seulement
  const sud = typeof E !== "undefined" && E && E.region === "sud";
  const t = txt.toLowerCase().replace(/,?\s*rentrer en [^,]+/, "").replace(/\(([^)]*)\)/g, (m, x) => !/\bsud\b/.test(x) ? m : x.trim() === "sud" ? (sud ? "" : " §") : (sud ? ", " + x : ""))
    .split(",").filter(x => !x.includes("§")).join(",");
  if(t.includes("toute l'année")){ for(let m=1;m<=12;m++) s.add(m); return s; }
  for(const part of t.split(/,| ou /)){
    const trouves = [];
    const re = /(janv|févr|fevr|mars|avr|mai|juin|juil|août|aout|sept|oct|nov|déc|dec)/g; let m;
    while((m = re.exec(part))){ trouves.push({m: JETONS.find(j => j[0] === m[1])[1], i: m.index}); }
    // « jusqu'en Oct » (ou « jusqu'à », « jusqu'au ») : la période se prolonge jusqu'à ce mois, sans trou
    const jusqu = r => /jusqu['’]\s*(en|à|a|au)\s*$/.test(part.slice(0, r.i));
    const prolonge = (de, a) => { for(let k=1;k<12;k++){ const x = ((de-1+k)%12)+1; s.add(x); if(x===a) break; } };
    if(trouves.length >= 2 && /[–-]/.test(part.slice(trouves[0].i, trouves[1].i))){
      let a = trouves[0].m, b = trouves[1].m;
      for(let k=0;k<12;k++){ const x = ((a-1+k)%12)+1; s.add(x); if(x===b) break; }
      for(const r of trouves.slice(2)){ if(jusqu(r)) prolonge(b, r.m); else s.add(r.m); }
    } else trouves.forEach((r, k) => { if(k > 0 && jusqu(r)) prolonge(trouves[k-1].m, r.m); else s.add(r.m); });
  }
  return s;
}
function jourDebut(txt, m){ // « Mi-mai » → le 15, « Fin mai » → le 25, sinon le 1er
  const re = /(mi-|fin )(janv|févr|fevr|mars|avr|mai|juin|juil|août|aout|sept|oct|nov|déc|dec)/g; let x;
  while((x = re.exec((txt||"").toLowerCase()))){ if(JETONS.find(j => j[0] === x[2])[1] === m) return x[1] === "mi-" ? 15 : 25; }
  return 1;
}
var COURANTES = ["Tomate","Courgette","Haricot vert nain","Laitue","Carotte","Radis","Pomme de terre","Tomate cerise","Concombre","Poivron","Aubergine","Oignon","Ail","Poireau","Petit pois","Betterave","Épinard","Fraisier","Chou pommé","Potimarron","Courge butternut","Melon","Échalote","Navet","Blette","Mâche","Basilic","Persil","Ciboulette","Thym","Menthe","Coriandre","Romarin","Framboisier","Pommier","Cerisier","Poirier","Prunier","Groseillier","Cassissier","Tulipe","Rosier","Lavande"];
