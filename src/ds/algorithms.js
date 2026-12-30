/**
 * Linked List Algorithms:
 * 1. Floyd's Cycle Detection (Fast & Slow Pointers) with step-by-step trace
 * 2. Shuffle vs Sequential Playback & Pointer Hop Comparison
 */

/**
 * Detects whether a linked list starting at `head` contains a cycle using
 * Floyd's Tortoise and Hare (Fast & Slow Pointers) algorithm.
 * Time: O(n), Space: O(1) (trace array is only for UI visualization).
 *
 * @param {import('./SongNode.js').SongNode | null} head
 * @param {number} [maxSteps=200]
 */
export function detectCycleWithSteps(head, maxSteps = 200) {
  if (!head) {
    return {
      hasCycle: false,
      cycleEntryId: null,
      meetingNodeId: null,
      steps: [],
      stepsCount: 0,
    };
  }

  let slow = head;
  let fast = head;
  const steps = [];
  let stepNum = 0;
  let hasCycle = false;
  let meetingNode = null;

  steps.push({
    step: stepNum,
    slowId: slow.id,
    slowName: slow.name,
    fastId: fast.id,
    fastName: fast.name,
    met: false,
    note: 'Initialized slow (1x) and fast (2x) at HEAD',
  });

  while (fast && fast.next && stepNum < maxSteps) {
    slow = slow.next;
    fast = fast.next.next;
    stepNum++;

    const met = slow === fast && slow !== null;
    steps.push({
      step: stepNum,
      slowId: slow ? slow.id : null,
      slowName: slow ? slow.name : 'NULL',
      fastId: fast ? fast.id : null,
      fastName: fast ? fast.name : 'NULL',
      met,
      note: met
        ? `Collision! Slow & Fast met at "${slow.name}" (${slow.id}) → Cycle detected`
        : !fast || !fast.next
          ? 'Fast pointer reached NULL → No cycle (linear list)'
          : `Slow → ${slow.id}, Fast → ${fast ? fast.id : 'NULL'}`,
    });

    if (met) {
      hasCycle = true;
      meetingNode = slow;
      break;
    }
  }

  let cycleEntry = null;
  if (hasCycle && meetingNode) {
    let p1 = head;
    let p2 = meetingNode;
    while (p1 !== p2) {
      p1 = p1.next;
      p2 = p2.next;
    }
    cycleEntry = p1;
  }

  return {
    hasCycle,
    cycleEntryId: cycleEntry ? cycleEntry.id : null,
    cycleEntryName: cycleEntry ? cycleEntry.name : null,
    meetingNodeId: meetingNode ? meetingNode.id : null,
    steps,
    stepsCount: stepNum,
  };
}

/**
 * Generates a Fisher-Yates shuffled playback order from linked list nodes.
 * Keeps `anchorId` (e.g., currently playing song) at index 0 if provided.
 *
 * @param {import('./SongNode.js').SongNode[]} nodes
 * @param {string | null} [anchorId=null]
 * @param {() => number} [rng=Math.random]
 */
export function generateShuffledOrder(nodes, anchorId = null, rng = Math.random) {
  if (!nodes || nodes.length === 0) return [];
  const copy = [...nodes];

  let startIdx = 0;
  if (anchorId !== null) {
    const foundIdx = copy.findIndex((n) => n.id === String(anchorId));
    if (foundIdx !== -1) {
      [copy[0], copy[foundIdx]] = [copy[foundIdx], copy[0]];
      startIdx = 1;
    }
  }

  for (let i = copy.length - 1; i > startIdx; i--) {
    const j = startIdx + Math.floor(rng() * (i - startIdx + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }

  return copy;
}

/**
 * Compares Sequential Linked List traversal vs Shuffled Playback.
 * Measures pointer hops in the underlying linked list, average jump distance,
 * and predictability.
 *
 * @param {import('./SongNode.js').SongNode[]} sequentialNodes
 * @param {import('./SongNode.js').SongNode[]} shuffledNodes
 */
export function comparePlaybackModes(sequentialNodes, shuffledNodes) {
  const n = sequentialNodes.length;
  if (n <= 1) {
    return {
      songCount: n,
      sequential: {
        order: sequentialNodes.map((s) => s.name),
        totalPointerHops: 0,
        avgHopDistance: 0,
        maxJump: 0,
        timeComplexityPerStep: 'O(1)',
      },
      shuffle: {
        order: shuffledNodes.map((s) => s.name),
        totalPointerHops: 0,
        avgHopDistance: 0,
        maxJump: 0,
        timeComplexityPerStep: 'O(n) in raw list / O(1) with index array',
      },
      transitions: [],
    };
  }

  const indexMap = new Map();
  sequentialNodes.forEach((node, idx) => indexMap.set(node.id, idx));

  let shuffleTotalHops = 0;
  let shuffleMaxJump = 0;
  const transitions = [];

  for (let i = 0; i < shuffledNodes.length - 1; i++) {
    const fromNode = shuffledNodes[i];
    const toNode = shuffledNodes[i + 1];
    const fromIdx = indexMap.get(fromNode.id) ?? 0;
    const toIdx = indexMap.get(toNode.id) ?? 0;
    const hopDistance = Math.abs(toIdx - fromIdx);

    shuffleTotalHops += hopDistance;
    if (hopDistance > shuffleMaxJump) shuffleMaxJump = hopDistance;

    transitions.push({
      step: i + 1,
      seqFrom: sequentialNodes[i].name,
      seqTo: sequentialNodes[i + 1].name,
      seqHop: 1,
      shufFrom: fromNode.name,
      shufTo: toNode.name,
      shufHop: hopDistance,
    });
  }

  const seqTotalHops = n - 1;
  return {
    songCount: n,
    sequential: {
      order: sequentialNodes.map((s) => s.name),
      totalPointerHops: seqTotalHops,
      avgHopDistance: Number((seqTotalHops / (n - 1)).toFixed(2)),
      maxJump: 1,
      timeComplexityPerStep: 'O(1) via node.next',
    },
    shuffle: {
      order: shuffledNodes.map((s) => s.name),
      totalPointerHops: shuffleTotalHops,
      avgHopDistance: Number((shuffleTotalHops / (n - 1)).toFixed(2)),
      maxJump: shuffleMaxJump,
      timeComplexityPerStep: 'O(n) raw pointer scan / O(1) with Fisher-Yates array',
    },
    transitions,
  };
}
