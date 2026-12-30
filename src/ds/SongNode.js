/**
 * SongNode represents a single song in a Linked List playlist.
 * Simulates dynamic memory allocation with a unique simulated memory address.
 */
let addrCounter = 0x1000;

export function resetMemoryCounter() {
  addrCounter = 0x1000;
}

export class SongNode {
  /**
   * @param {Object} params
   * @param {string} params.id - Unique Song ID (e.g. "S-101")
   * @param {string} params.name - Song title
   * @param {string} params.artist - Artist name
   * @param {number} [params.duration=195] - Duration in seconds
   * @param {string} [params.color] - Accent color for album art badge
   */
  constructor({ id, name, artist, duration = 195, color = '#1DB954' }) {
    this.id = String(id);
    this.name = name;
    this.artist = artist;
    this.duration = duration;
    this.color = color;
    this.memoryAddr = `0x${addrCounter.toString(16).toUpperCase()}`;
    addrCounter += 0x18;

    /** @type {SongNode | null} */
    this.next = null;
    /** @type {SongNode | null} */
    this.prev = null;
  }

  /**
   * Returns a plain serializable snapshot of the node and its pointer addresses.
   */
  toJSON() {
    return {
      id: this.id,
      name: this.name,
      artist: this.artist,
      duration: this.duration,
      color: this.color,
      memoryAddr: this.memoryAddr,
      nextId: this.next ? this.next.id : null,
      nextAddr: this.next ? this.next.memoryAddr : 'NULL',
      prevId: this.prev ? this.prev.id : null,
      prevAddr: this.prev ? this.prev.memoryAddr : 'NULL',
    };
  }
}
