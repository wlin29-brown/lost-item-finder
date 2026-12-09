import {describe,it,expect} from "vitest";
import {metrics,selectThreshold,type ScoredCase} from "../../scripts/evaluationMetrics";

const rows:ScoredCase[]=[
  {id:"present",kind:"present",truth:["right"],ranked:[{id:"wrong",score:.9,sameClass:true},{id:"right",score:.8,sameClass:true}]},
  {id:"absent",kind:"absent",truth:[],ranked:[{id:"wrong",score:.85,sameClass:true}]},
];
describe("diagnostic evaluation",()=>{
  it("counts no-match false alarms per query and wrong returned candidates separately",()=>{
    const m=metrics(rows,.8);
    expect(m.recallAt3).toBe(1);expect(m.rawTop1Accuracy).toBe(0);expect(m.mrr).toBe(.5);
    expect(m.noMatchFpr).toBe(1);expect(m.noMatchFalsePositives).toBe(1);
    expect(m.precision).toBeCloseTo(1/3);expect(m.sameClassFalsePositiveCandidates).toBe(2);
  });
  it("does not confuse raw retrieval recall with recall after rejection",()=>{
    const m=metrics(rows,.95);
    expect(m.rawRecallAt3).toBe(1);expect(m.recallAt3).toBe(0);expect(m.noMatchFpr).toBe(0);
    expect(m.queries.every(x=>x.returned.length===0)).toBe(true);
  });
  it("reports the recall cost of a validation no-match constraint",()=>{
    const normal=selectThreshold(rows),strict=selectThreshold(rows,.1);
    expect(normal.threshold).toBe(.8);expect(normal.metrics.recallAt3).toBe(1);
    expect(strict.metrics.noMatchFpr).toBe(0);expect(strict.metrics.recallAt3).toBe(0);
  });
});
