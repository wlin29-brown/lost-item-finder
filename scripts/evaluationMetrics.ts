export type ScoredCase = {
  id: string; kind: string; truth: string[];
  ranked: {id: string; score: number; sameClass: boolean}[];
};

export function metrics(rows: ScoredCase[], threshold: number) {
  let tp=0,fp=0,fn=0,rr=0,recall=0,rawRecall=0,top1=0,positive=0,negative=0,falsePositive=0,sameClassFp=0;
  const queries=rows.map(c=>{
    const selected=c.ranked.filter(x=>x.score>=threshold).slice(0,3);
    const ids=selected.map(x=>x.id), hits=ids.filter(id=>c.truth.includes(id)).length;
    tp+=hits; fp+=ids.length-hits; fn+=c.truth.length-hits;
    sameClassFp+=selected.filter(x=>!c.truth.includes(x.id)&&x.sameClass).length;
    if(c.truth.length) {
      positive++; recall+=hits/c.truth.length;
      rawRecall+=c.ranked.slice(0,3).filter(x=>c.truth.includes(x.id)).length/c.truth.length;
      if(c.ranked[0]&&c.truth.includes(c.ranked[0].id)) top1++;
      const rank=c.ranked.findIndex(x=>c.truth.includes(x.id)); if(rank>=0) rr+=1/(rank+1);
    } else {negative++; if(ids.length) falsePositive++;}
    return {id:c.id,kind:c.kind,truth:c.truth,returned:ids,top:c.ranked.slice(0,3)};
  });
  return {recallAt3:positive?recall/positive:null,rawRecallAt3:positive?rawRecall/positive:null,
    rawTop1Accuracy:positive?top1/positive:null,mrr:positive?rr/positive:null,
    noMatchFpr:negative?falsePositive/negative:null,noMatchFalsePositives:falsePositive,
    precision:tp+fp?tp/(tp+fp):0,f1:2*tp+fp+fn?2*tp/(2*tp+fp+fn):0,
    truePositiveCandidates:tp,falsePositiveCandidates:fp,sameClassFalsePositiveCandidates:sameClassFp,
    positiveQueries:positive,noMatchQueries:negative,queries};
}

// Validation only. Ties prefer fewer no-match false alarms, then a higher threshold.
// 1.01 permits rejecting all candidates when a constraint cannot otherwise be met.
export function selectThreshold(validation: ScoredCase[], maxNoMatchFpr=1) {
  let best: {threshold:number;metrics:ReturnType<typeof metrics>} | undefined;
  for(let n=0;n<=101;n++) {
    const m=metrics(validation,n/100);
    if((m.noMatchFpr??0)>maxNoMatchFpr) continue;
    if(!best || m.f1>best.metrics.f1 || (m.f1===best.metrics.f1 && (m.noMatchFpr??0)<=(best.metrics.noMatchFpr??0)))
      best={threshold:n/100,metrics:m};
  }
  return best!;
}
