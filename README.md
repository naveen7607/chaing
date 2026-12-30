# CHAIN-G — Music Playlist Management System

**CHAIN-G** is an interactive, Spotify-inspired Music Playlist Management System built to demonstrate **Linked List** data structures, pointer manipulation, and algorithmic traversal in action.

## Architecture

- `cpp/chain_g.cpp` — Complete C++17 implementation with sectioned comments (`SongNode`, `SinglyLinkedList`, `DoublyLinkedList`, `CircularLinkedList`, `detectCycle`, `compareShuffleVsSequential`)
- `src/ds/SongNode.js` — Node structure (`id`, `name`, `artist`, `duration`, `albumColor`, `next`, `prev`)
- `src/ds/SinglyLinkedList.js` — Basic playlist supporting forward-only traversal, O(1) head insert, O(n) tail/position operations, and in-place reversal
- `src/ds/DoublyLinkedList.js` — Full bidirectional playlist (`next` & `prev` pointers), O(1) neighbor removal, current pointer tracking (`play`, `next`, `previous`), and in-place reversal
- `src/ds/CircularLinkedList.js` — Repeat-mode playlist where `tail.next === head` and `head.prev === tail` for seamless looping
- `src/ds/algorithms.js` —
  - **In-place Linked List Reversal** (`reverseSingly`, `reverseDoubly`)
  - **Floyd's Fast & Slow Pointers** (`detectCycle` with step-by-step trace for visualization)
  - **Shuffle vs Sequential Playback** (`generateShuffleOrder`, `comparePlaybackModes` analyzing pointer hops, jump variance, and repeat guarantees)
- `tests/linkedLists.test.js` — Automated unit tests using Node's built-in test runner (`node --test`)
- `public/` — Interactive Spotify-style Web UI with:
  - Live **Linked List Node & Pointer Visualizer** (`HEAD`, `TAIL`, `CURRENT`, `next` →, ← `prev` arrows, and circular loop indicator)
  - **Data Structure Mode Switcher** (Singly, Doubly, Circular/Repeat)
  - **Playback Controls** (Play/Pause, Previous, Next, Reverse Playlist, Shuffle Toggle)
  - **Floyd's Cycle Detection Lab** (step-by-step Fast & Slow pointer animation)
  - **Shuffle vs Sequential Playback Analyzer** (side-by-side comparison of traversal order, pointer hops, and entropy)
- `server.js` — Zero-dependency Node.js HTTP server to serve the web app

## Running Locally

### 1. Run Unit Tests
```bash
node --test
```

### 2. Start the Web App
```bash
node server.js
```
Then open `http://localhost:3000` in your browser.

### 3. Compile & Run the C++ Implementation
```bash
g++ -std=c++17 cpp/chain_g.cpp -o chain_g
./chain_g
```
