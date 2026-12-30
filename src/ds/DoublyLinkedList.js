import { SongNode } from './SongNode.js';

/**
 * DoublyLinkedList: Bidirectional playlist with next & prev pointers.
 * - Next navigation: O(1)
 * - Previous navigation: O(1)
 * - Remove known node: O(1) pointer rewiring
 * - In-place reversal: O(n) time, O(1) space
 */
export class DoublyLinkedList {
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
    node.next = null;
    node.prev = null;

    if (!this.head) {
      this.head = node;
      this.tail = node;
      this.current = node;
    } else {
      node.prev = this.tail;
      this.tail.next = node;
      this.tail = node;
    }
    this.nodeMap.set(node.id, node);
    this.length++;
    return node;
  }

  prepend(songData) {
    const node = songData instanceof SongNode ? songData : new SongNode(songData);
    node.prev = null;
    node.next = this.head;

    if (this.head) {
      this.head.prev = node;
    } else {
      this.tail = node;
      this.current = node;
    }
    this.head = node;
    this.nodeMap.set(node.id, node);
    this.length++;
    return node;
  }

  /**
   * O(1) removal using nodeMap + direct prev/next pointer rewiring.
   */
  removeById(id) {
    const targetId = String(id);
    const curr = this.nodeMap.get(targetId);
    if (!curr) return null;

    if (curr.prev) {
      curr.prev.next = curr.next;
    } else {
      this.head = curr.next;
    }

    if (curr.next) {
      curr.next.prev = curr.prev;
    } else {
      this.tail = curr.prev;
    }

    if (this.current === curr) {
      this.current = curr.next || curr.prev || null;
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
    if (nextNode) {
      nextNode.prev = node;
    } else {
      this.tail = node;
    }
    this.nodeMap.set(node.id, node);
    this.length++;
    return node;
  }

  /**
   * O(1) forward navigation
   */
  next() {
    if (!this.current) return null;
    if (this.current.next) {
      this.current = this.current.next;
      return this.current;
    }
    return null;
  }

  /**
   * O(1) backward navigation
   */
  previous() {
    if (!this.current) return null;
    if (this.current.prev) {
      this.current = this.current.prev;
      return this.current;
    }
    return null;
  }

  /**
   * In-place Doubly Linked List Reversal: swaps next and prev pointers on every node.
   */
  reverse() {
    if (!this.head || !this.head.next) return this.head;

    let curr = this.head;
    let temp = null;

    while (curr) {
      temp = curr.prev;
      curr.prev = curr.next;
      curr.next = temp;
      curr = curr.prev; // Move to original next
    }

    // Swap head and tail
    temp = this.head;
    this.head = this.tail;
    this.tail = temp;

    return this.head;
  }

  toArray() {
    const result = [];
    const seen = new Set();
    let curr = this.head;
    while (curr && !seen.has(curr)) {
      seen.add(curr);
      result.push(curr);
      curr = curr.next;
    }
    return result;
  }
}
