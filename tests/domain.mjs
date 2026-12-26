import assert from 'node:assert/strict';import {initial,change,snapshotSchema} from '../src/domain.ts';
const state=initial(),at='2026-12-02T12:00:00.000Z',id='123e4567-e89b-42d3-a456-426614174000';
assert(snapshotSchema.safeParse(state).success);
const updated=change(state,'morgan','status','suspended',at,id);assert(updated);assert.equal(updated.identities[0].status,'suspended');assert.equal(updated.events[0].from,'active');assert.equal(updated.revision,1);assert.equal(state.identities[0].status,'active');
assert.equal(change(state,'morgan','status','active',at,id),null);assert.equal(change(state,'morgan','role','suspended',at,id),null);assert.equal(change(state,'morgan','role','viewer','bad-date',id),null);assert.equal(change(state,'morgan','role','viewer',at,'bad-id'),null);
assert(!snapshotSchema.safeParse({...state,identities:[state.identities[0],state.identities[0],state.identities[2],state.identities[3]]}).success);assert(!snapshotSchema.safeParse({...state,identities:[{...state.identities[0],status:'root'},...state.identities.slice(1)]}).success);
console.log('PASS domain: validated identities, bounded events and immutable changes');
