import test from 'node:test';
import assert from 'node:assert/strict';

import { SongNode } from '../src/ds/SongNode.js';
import { SinglyLinkedList } from '../src/ds/SinglyLinkedList.js';
import { DoublyLinkedList } from '../src/ds/DoublyLinkedList.js';
import { CircularLinkedList } from '../src/ds/CircularLinkedList.js';
import {
  detectCycleWithSteps,
  generateShuffledOrder,
  comparePlaybackModes,
} from '../src/ds/algorithms.js';

const sampleSongs = [
  { id: 'S-1', name: 'Song A', artist: 'Artist 1' },
  { id: 'S-2', name: 'Song B', artist: 'Artist 2' },
  { id: 'S-3', name: 'Song C', artist: 'Artist 3' },
  { id: 'S-4', name: 'Song D', artist: 'Artist 4' },
];

test('SinglyLinkedList: append, play, next, previous, remove, and reverse', () => {
  const list = new SinglyLinkedList();
  sampleSongs.forEach((s) => list.append(s));

  assert.equal(list.length, 4);
  assert.equal(list.head.name, 'Song A');
  assert.equal(list.tail.name, 'Song D');
  assert.equal(list.current.name, 'Song A');
  assert.equal(list.head.next.prev, null);

  assert.equal(list.next().name, 'Song B');
  assert.equal(list.next().name, 'Song C');
  // SinglyLinkedList is forward-only: previous() must return null and keep current unchanged
  assert.equal(list.previous(), null);
  assert.equal(list.current.name, 'Song C');

  // Insert after current ("Play Next")
  list.insertAfterCurrent({ id: 'S-2B', name: 'Song C2', artist: 'Artist 3' });
  assert.equal(list.current.next.name, 'Song C2');
  list.removeById('S-2B');

  // Remove middle node
  const removed = list.removeById('S-2');
  assert.equal(removed.name, 'Song B');
  assert.equal(list.length, 3);
  assert.deepEqual(
    list.toArray().map((n) => n.name),
    ['Song A', 'Song C', 'Song D']
  );

  // Reverse in place
  list.reverse();
  assert.deepEqual(
    list.toArray().map((n) => n.name),
    ['Song D', 'Song C', 'Song A']
  );
  assert.equal(list.head.name, 'Song D');
  assert.equal(list.tail.name, 'Song A');
});

test('DoublyLinkedList: bidirectional pointers, O(1) next/prev, remove, reverse', () => {
  const list = new DoublyLinkedList();
  sampleSongs.forEach((s) => list.append(s));

  assert.equal(list.current.name, 'Song A');
  assert.equal(list.previous(), null);
  assert.equal(list.next().name, 'Song B');
  assert.equal(list.next().name, 'Song C');
  assert.equal(list.current.prev.name, 'Song B');
  assert.equal(list.current.next.name, 'Song D');

  // Remove current node (Song C) -> current moves to Song D
  list.removeById('S-3');
  assert.equal(list.current.name, 'Song D');
  assert.equal(list.current.prev.name, 'Song B');
  assert.equal(list.head.next.next.name, 'Song D');

  // Reverse doubly linked list
  list.reverse();
  assert.deepEqual(
    list.toArray().map((n) => n.name),
    ['Song D', 'Song B', 'Song A']
  );
  assert.equal(list.head.prev, null);
  assert.equal(list.tail.next, null);
  assert.equal(list.head.next.prev, list.head);
});

test('CircularLinkedList: repeat wrap-around and circular reversal', () => {
  const list = new CircularLinkedList();
  sampleSongs.forEach((s) => list.append(s));

  assert.equal(list.tail.next, list.head);
  assert.equal(list.head.prev, list.tail);

  // Wrap backward from head -> tail
  assert.equal(list.previous().name, 'Song D');
  // Wrap forward from tail -> head
  assert.equal(list.next().name, 'Song A');

  // Remove head and verify circularity remains intact
  list.removeById('S-1');
  assert.equal(list.length, 3);
  assert.equal(list.head.name, 'Song B');
  assert.equal(list.tail.next, list.head);
  assert.equal(list.head.prev, list.tail);

  // Reverse circular list
  list.reverse();
  assert.deepEqual(
    list.toArray().map((n) => n.name),
    ['Song D', 'Song C', 'Song B']
  );
  assert.equal(list.tail.next, list.head);
  assert.equal(list.head.prev, list.tail);
});

test("Floyd's Cycle Detection: linear vs circular vs rho-shaped cycle", () => {
  const linear = new DoublyLinkedList();
  sampleSongs.forEach((s) => linear.append(s));
  const linearRes = detectCycleWithSteps(linear.head);
  assert.equal(linearRes.hasCycle, false);
  assert.equal(linearRes.cycleEntryId, null);

  const circular = new CircularLinkedList();
  sampleSongs.forEach((s) => circular.append(s));
  const circularRes = detectCycleWithSteps(circular.head);
  assert.equal(circularRes.hasCycle, true);
  assert.equal(circularRes.cycleEntryId, 'S-1');

  // Rho-shaped cycle: S-1 -> S-2 -> S-3 -> S-4 -> back to S-2
  const n1 = new SongNode(sampleSongs[0]);
  const n2 = new SongNode(sampleSongs[1]);
  const n3 = new SongNode(sampleSongs[2]);
  const n4 = new SongNode(sampleSongs[3]);
  n1.next = n2;
  n2.next = n3;
  n3.next = n4;
  n4.next = n2;

  const rhoRes = detectCycleWithSteps(n1);
  assert.equal(rhoRes.hasCycle, true);
  assert.equal(rhoRes.cycleEntryId, 'S-2');
});

test('Shuffle vs Sequential comparison', () => {
  const list = new DoublyLinkedList();
  sampleSongs.forEach((s) => list.append(s));
  const seq = list.toArray();
  const shuf = generateShuffledOrder(seq, 'S-1', () => 0.42);

  assert.equal(shuf.length, seq.length);
  assert.equal(shuf[0].id, 'S-1');
  assert.deepEqual(
    new Set(shuf.map((n) => n.id)),
    new Set(seq.map((n) => n.id))
  );

  const comparison = comparePlaybackModes(seq, shuf);
  assert.equal(comparison.sequential.totalPointerHops, 3);
  assert.equal(comparison.sequential.avgHopDistance, 1);
  assert.equal(comparison.transitions.length, 3);
});
