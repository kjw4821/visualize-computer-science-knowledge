'use strict';

// Enumerate ternary patterns. A dash removes a variable from a product.
function minimize(cells,n) {
  const ones=range(cells.length).filter(i=>cells[i]===1);
  const candidates=[];
  function visit(pattern) {
    if(pattern.length<n) {
      for(const bit of '-01') visit(pattern+bit);
      return;
    }
    const indices=range(cells.length).filter(i=>[...pattern].every((b,j)=>b==='-'||b===bits(i,n)[j]));
    if(indices.some(i=>cells[i]===0)||!indices.some(i=>cells[i]===1)) return;
    candidates.push({pattern,indices,cost:pattern.replaceAll('-','').length});
  }
  visit('');
  const primes=candidates.filter(g=>!candidates.some(h=>h.cost<g.cost&&g.indices.every(i=>h.indices.includes(i))))
    .sort((a,b)=>a.cost-b.cost);
  // Exact cover search with overlapping groups allowed. Minimize terms, then literals.
  let best,cost=Infinity;
  function cover(left,chosen,total){
    if(!left.length){
      if(!best||chosen.length<best.length||(chosen.length===best.length&&total<cost)){
        best=chosen;
        cost=total;
      }
      return;
    }
    if(best&&chosen.length>=best.length) return;
    for(const g of primes.filter(g=>g.indices.includes(left[0]))) {
      cover(left.filter(i=>!g.indices.includes(i)),[...chosen,g],total+g.cost);
    }
  }
  cover(ones,[],0);
  return {ones,primes,groups:best,cost};
}
