import test from "node:test";
import assert from "node:assert/strict";
import {reminders,activityKey} from "../src/utils/activities.js";
import {commercialAgenda} from "../src/utils/commercialAgenda.js";

const a={id:"1",version:"a",date:"2026-12-29",time:"00:10",notice:"15"};
test("El aviso cruza medianoche en Chile y respeta el minuto configurado",()=>{
  assert.equal(reminders([a],new Date("2026-12-29T02:54Z")).length,0);
  assert.equal(reminders([a],new Date("2026-12-29T02:55Z")).length,1);
});
test("Omite avisos desactivados y actividades cerradas",()=>{
  assert.deepEqual(reminders([{...a,done:true},{...a,notice:""}],new Date("2027-01-01")),[]);
  assert.notEqual(activityKey("a"),activityKey("b"));
});
test("La agenda excluye completadas y ordena actividades junto al CRM",()=>{
  const groups=commercialAgenda({today:a.date,activities:[a,{...a,done:true}],active:[],
    crm:[{followup:a.date,followupTime:"01:00"}]});
  assert.deepEqual(groups.today.map(e=>e.time),["00:10","01:00"]);
});
