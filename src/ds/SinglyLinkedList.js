import { SongNode } from './SongNode.js';

/**
 * SinglyLinkedList: Basic forward-only playlist.
 * - Next navigation: O(1)
 * - Previous navigation: Not supported (forward-only, no prev pointer)
 * - Prepend: O(1), Append: O(1) with tail pointer
 */
export class SinglyLinkedList {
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
    node.prev = null; // Singly linked list does not maintain prev pointers

    if (!this.head) {
      this.head = node;
      this.tail = node;
      this.current = node;
    } else {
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
    this.head = node;
    if (!this.tail) {
      this.tail = node;
      this.current = node;
    }
    this.nodeMap.set(node.id, node);
    this.length++;
    return node;
  }

  removeById(id) {
    if (!this.head) return null;
    const targetId = String(id);

    if (this.head.id === targetId) {
      const removed = this.head;
      this.head = this.head.next;
      if (!this.head) {
        this.tail = null;
        this.current = null;
      } else if (this.current === removed) {
        this.current = this.head;
      }
      removed.next = null;
      this.nodeMap.delete(targetId);
      this.length--;
      return removed;
    }

    let prev = this.head;
    let curr = this.head.next;
    while (curr) {
      if (curr.id === targetId) {
        prev.next = curr.next;
        if (curr === this.tail) {
          this.tail = prev;
        }
        if (this.current === curr) {
          this.current = curr.next || prev;
        }
        curr.next = null;
        this.nodeMap.delete(targetId);
        this.length--;
        return curr;
      }
      prev = curr;
      curr = curr.next;
    }
    return null;
  }

  playById(id) {
    const node = this.nodeMap.get(String(id)) || null;
    if (node) this.current = node;
    return node;
  }

  /**
   * O(1) insert immediately after the current node ("Play Next").
   */
  insertAfterCurrent(songData) {
    if (!this.current) return this.append(songData);
    const node = songData instanceof SongNode ? songData : new SongNode(songData);
    node.prev = null;
    node.next = this.current.next;
    this.current.next = node;
    if (this.current === this.tail) {
      this.tail = node;
    }
    this.nodeMap.set(node.id, node);
    this.length++;
    return node;
  }

  /**
   * O(1) forward step via current.next
   */
  next() {
    if (!this.current) return null;
    if (this.current.next) {
      this.current = this.current.next;
      return this.current;
    }
    return null; // End of non-circular playlist
  }

  /**
   * Backward navigation is not supported in a Singly Linked List (no prev pointer).
   */
  previous() {
    return null;
  }

  /**
   * In-place Singly Linked List Reversal: O(n) time, O(1) extra space
   */
  reverse() {
    if (!this.head || !this.head.next) return this.head;
    let prev = null;
    let curr = this.head;
    this.tail = this.head;

    while (curr) {
      const nextTemp = curr.next;
      curr.next = prev;
      prev = curr;
      curr = nextTemp;
    }

    this.head = prev;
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
