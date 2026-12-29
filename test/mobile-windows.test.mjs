import { test } from 'node:test';
import assert from 'node:assert/strict';
import {validateInterest} from '../functions/core.mjs';
import {aggregateDemand, validatePassengerInterest} from '../functions/demand.mjs';

const leg = {from:'ESH',to:'NQY',date:'2027-01-16',slot:null,slots:[0,2]};
const request = (outbound=leg,inbound=null) => ({
  outbound,inbound,passengers:2,contactEmail:'test@example.invalid',contactConsent:true
});

test('multi-window interest preserves options without duplicating journeys', () => {
  const record=validatePassengerInterest(request([leg]),'2027-01-01');
  assert.deepEqual(record.outbound[0].slots,[0,2]);
  const [route]=aggregateDemand([{...record,status:'interest'}],'2027-01-01');
  assert.equal(route.people,2);
  assert.equal(route.requests,1);
  assert.deepEqual(route.windows,[2,0,2,0]);
  assert.deepEqual(route.windowRequests,[1,0,1,0]);
  assert.equal(route.flexible,0);
});
test('single explicit slot and flexible legacy records retain their semantics', () => {
  const old={...leg,slot:null};delete old.slots;
  assert.equal(validateInterest(request(old)).outbound.slot,null);
  const single=validateInterest(request({...leg,slots:[1]})).outbound;
  assert.equal(single.slot,1);
  assert.equal(single.slots,undefined);
});
test('invalid slots and impossible same-day returns are rejected', () => {
  for (const slots of [[],[4],[0,'2'],[0,1,2,3,4]]) {
    assert.throws(()=>validateInterest(request({...leg,slots})));
  }
  const back={from:'NQY',to:'ESH',date:leg.date,slot:null,slots:[1,3]};
  assert.throws(()=>validateInterest(request(leg,back)));
  assert.doesNotThrow(()=>validateInterest(request({...leg,slots:[0,1]},{...back,slots:[2,3]})));
});
