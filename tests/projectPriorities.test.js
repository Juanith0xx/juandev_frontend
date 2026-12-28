import test from "node:test";
import assert from "node:assert/strict";
import {projectPriorities} from "../src/utils/projectPriorities.js";

const today="2026-12-28";
test("Ordena atrasos, hoy, saldos finales y entregas hasta siete días inclusive",()=>{
  const active=["2027-01-04","2027-01-05","2026-12-28","2026-12-20"].map(deadline=>({deadline}));
  const projects=["done","cancelled"].map(stage=>({stage,balance:1}));
  projects.push({stage:"done",balance:0});
  const rows=projectPriorities({today,active},projects);
  assert.deepEqual(rows.map(r=>r.days),[-8,0,undefined,7]);
  assert.equal(rows[2].collection,true);
});
test("Agrupa alertas y evita márgenes sin datos o iguales al umbral",()=>{
  const active=[{margin:null},{margin:0.2},{margin:-0.1,deadline:today},{margin:0.15}];
  const rows=projectPriorities({today,active},[]);
  assert.equal(rows.length,2);
  assert.equal(rows[0].delivery,"soon");
  assert.ok(rows.every(r=>r.lowMargin));
});
