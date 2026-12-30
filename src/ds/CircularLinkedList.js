import { SongNode } from './SongNode.js';

/**
 * CircularLinkedList: Repeat-mode playlist where tail.next === head and head.prev === tail.
 * Enables seamless infinite looping with Next and Previous.
 */
export class CircularLinkedList {
  constructor() {
    /** @type {SongNode | null} */
    this.head = null;
    /** @type {SongNode | null} */
    this.tail = null;
    /** @type {SongNode | null} */
    this.current = null;
    this.length = 0;
    /** @type {Map<string, SongNode>} */
    this.nodeMap = new Map();
  }

  hasId(id) {
    return this.nodeMap.has(String(id));
  }

  append(songData) {
    const node = songData instanceof SongNode ? songData : new SongNode(songData);

    if (!this.head) {
      this.head = node;
      this.tail = node;
      this.current = node;
      node.next = node;
      node.prev = node;
    } else {
      node.prev = this.tail;
      node.next = this.head;
      this.tail.next = node;
      this.head.prev = node;
      this.tail = node;
    }
    this.nodeMap.set(node.id, node);
    this.length++;
    return node;
  }

  /**
   * O(1) removal using nodeMap + circular pointer rewiring.
   */
  removeById(id) {
    if (!this.head) return null;
    const targetId = String(id);
    const curr = this.nodeMap.get(targetId);
    if (!curr) return null;

    if (this.length === 1) {
      this.head = null;
      this.tail = null;
      this.current = null;
    } else {
      curr.prev.next = curr.next;
      curr.next.prev = curr.prev;
      if (curr === this.head) this.head = curr.next;
      if (curr === this.tail) this.tail = curr.prev;
      if (this.current === curr) this.current = curr.next;
    }
    curr.next = null;
    curr.prev = null;
    this.nodeMap.delete(targetId);
    this.length--;
    return curr;
  }

  /**
   * O(1) lookup via nodeMap.
   */
  playById(id) {
    const node = this.nodeMap.get(String(id)) || null;
    if (node) this.current = node;
    return node;
  }

  /**
   * O(1) insert immediately after current ("Play Next").
   */
  insertAfterCurrent(songData) {
    if (!this.current) return this.append(songData);
    const node = songData instanceof SongNode ? songData : new SongNode(songData);
    const nextNode = this.current.next;
    node.prev = this.current;
    node.next = nextNode;
    this.current.next = node;
    nextNode.prev = node;
    if (this.current === this.tail) {
      this.tail = node;
    }
    this.nodeMap.set(node.id, node);
    this.length++;
    return node;
  }

  /**
   * O(1) forward navigation — wraps around from tail to head
   */
  next() {
    if (!this.current) return null;
    this.current = this.current.next;
    return this.current;
  }

  /**
   * O(1) backward navigation — wraps around from head to tail
   */
  previous() {
    if (!this.current) return null;
    this.current = this.current.prev;
    return this.current;
  }

  /**
   * In-place Circular Doubly Linked List Reversal
   */
  reverse() {
    if (!this.head || this.length <= 1) return this.head;

    let curr = this.head;
    for (let i = 0; i < this.length; i++) {
      const temp = curr.next;
      curr.next = curr.prev;
      curr.prev = temp;
      curr = temp; // advance to original next
    }

    const oldHead = this.head;
    this.head = this.tail;
    this.tail = oldHead;

    return this.head;
  }

  toArray() {
    const result = [];
    let curr = this.head;
    for (let i = 0; i < this.length && curr; i++) {
      result.push(curr);
      curr = curr.next;
    }
    return result;
  }
}
