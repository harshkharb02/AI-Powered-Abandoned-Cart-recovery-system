import test from "node:test";
import assert from "node:assert/strict";
import { initial, summary } from "../src/lib/sampleRecovery.js";
test("sample calls only count recovered orders once",()=>{
  assert.deepEqual(summary(initial),{calls:3,wins:2,revenue:2998,rate:33});
  assert.deepEqual(summary([...initial,0,1,0]),{calls:5,wins:3,revenue:6497,rate:50});
  assert.equal(summary([...initial,1]).revenue,2998);
  assert.equal(summary(initial).calls,3);
});
