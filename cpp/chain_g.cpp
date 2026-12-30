#include <algorithm>
#include <cmath>
#include <iostream>
#include <random>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

// ============================================================================
// SECTION 1: SONG NODE & DYNAMIC MEMORY STRUCTURE
// ============================================================================
struct SongNode {
    string songId;
    string name;
    string artist;
    int duration; // in seconds
    SongNode* next;
    SongNode* prev;

    SongNode(const string& id, const string& songName, const string& artistName, int dur = 200)
        : songId(id), name(songName), artist(artistName), duration(dur), next(nullptr), prev(nullptr) {}
};

// ============================================================================
// SECTION 2: SINGLY LINKED LIST (Forward-Only Playlist)
// - Next: O(1) via current->next
// - Previous: Not supported (forward-only, no prev pointer)
// - Reverse: O(n) in-place pointer reversal
// ============================================================================
class SinglyLinkedList {
public:
    SongNode* head = nullptr;
    SongNode* tail = nullptr;
    SongNode* current = nullptr;
    int length = 0;

    ~SinglyLinkedList() {
        SongNode* curr = head;
        while (curr != nullptr) {
            SongNode* nxt = curr->next;
            delete curr;
            curr = nxt;
        }
    }

    SongNode* append(const string& id, const string& name, const string& artist, int dur = 200) {
        SongNode* node = new SongNode(id, name, artist, dur);
        if (head == nullptr) {
            head = tail = current = node;
        } else {
            tail->next = node;
            tail = node;
        }
        length++;
        return node;
    }

    bool removeById(const string& id) {
        if (head == nullptr) return false;

        if (head->songId == id) {
            SongNode* removed = head;
            head = head->next;
            if (head == nullptr) {
                tail = current = nullptr;
            } else if (current == removed) {
                current = head;
            }
            delete removed;
            length--;
            return true;
        }

        SongNode* prev = head;
        SongNode* curr = head->next;
        while (curr != nullptr) {
            if (curr->songId == id) {
                prev->next = curr->next;
                if (curr == tail) tail = prev;
                if (current == curr) current = (curr->next != nullptr) ? curr->next : prev;
                delete curr;
                length--;
                return true;
            }
            prev = curr;
            curr = curr->next;
        }
        return false;
    }

    SongNode* nextSong() {
        if (current != nullptr && current->next != nullptr) {
            current = current->next;
            return current;
        }
        return nullptr;
    }

    // Singly Linked List cannot move backward (no prev pointer)
    SongNode* previousSong() {
        return nullptr;
    }

    void reverse() {
        if (head == nullptr || head->next == nullptr) return;
        SongNode* prev = nullptr;
        SongNode* curr = head;
        tail = head;

        while (curr != nullptr) {
            SongNode* nxt = curr->next;
            curr->next = prev;
            prev = curr;
            curr = nxt;
        }
        head = prev;
    }

    void printPlaylist() const {
        SongNode* curr = head;
        while (curr != nullptr) {
            cout << curr->name << " (" << curr->songId << ", addr=" << curr << ")";
            if (curr->next != nullptr) cout << " -> ";
            curr = curr->next;
        }
        cout << " -> NULL\n";
    }
};

// ============================================================================
// SECTION 3: DOUBLY LINKED LIST (Bidirectional Navigation + O(1) Lookup)
// - Next: O(1) via current->next
// - Previous: O(1) via current->prev
// - Remove by ID: O(1) using unordered_map + neighbor pointer rewiring
// - Reverse: O(n) in-place swap of next and prev pointers
// ============================================================================
class DoublyLinkedList {
public:
    SongNode* head = nullptr;
    SongNode* tail = nullptr;
    SongNode* current = nullptr;
    int length = 0;
    unordered_map<string, SongNode*> nodeMap;

    ~DoublyLinkedList() {
        SongNode* curr = head;
        while (curr != nullptr) {
            SongNode* nxt = curr->next;
            delete curr;
            curr = nxt;
        }
    }

    SongNode* append(const string& id, const string& name, const string& artist, int dur = 200) {
        SongNode* node = new SongNode(id, name, artist, dur);
        if (head == nullptr) {
            head = tail = current = node;
        } else {
            node->prev = tail;
            tail->next = node;
            tail = node;
        }
        nodeMap[id] = node;
        length++;
        return node;
    }

    SongNode* insertAfterCurrent(const string& id, const string& name, const string& artist, int dur = 200) {
        if (current == nullptr) return append(id, name, artist, dur);
        SongNode* node = new SongNode(id, name, artist, dur);
        SongNode* nxt = current->next;

        node->prev = current;
        node->next = nxt;
        current->next = node;

        if (nxt != nullptr) {
            nxt->prev = node;
        } else {
            tail = node;
        }
        nodeMap[id] = node;
        length++;
        return node;
    }

    bool removeById(const string& id) {
        auto it = nodeMap.find(id);
        if (it == nodeMap.end()) return false;

        SongNode* curr = it->second;
        if (curr->prev != nullptr) curr->prev->next = curr->next;
        else head = curr->next;

        if (curr->next != nullptr) curr->next->prev = curr->prev;
        else tail = curr->prev;

        if (current == curr) {
            current = (curr->next != nullptr) ? curr->next : curr->prev;
        }

        nodeMap.erase(it);
        delete curr;
        length--;
        return true;
    }

    SongNode* playById(const string& id) {
        auto it = nodeMap.find(id);
        if (it == nodeMap.end()) return nullptr;
        current = it->second;
        return current;
    }

    SongNode* nextSong() {
        if (current != nullptr && current->next != nullptr) {
            current = current->next;
            return current;
        }
        return nullptr;
    }

    SongNode* previousSong() {
        if (current != nullptr && current->prev != nullptr) {
            current = current->prev;
            return current;
        }
        return nullptr;
    }

    void reverse() {
        if (head == nullptr || head->next == nullptr) return;
        SongNode* curr = head;
        while (curr != nullptr) {
            swap(curr->prev, curr->next);
            curr = curr->prev; // Move to original next
        }
        swap(head, tail);
    }

    vector<SongNode*> toVector() const {
        vector<SongNode*> nodes;
        SongNode* curr = head;
        while (curr != nullptr) {
            nodes.push_back(curr);
            curr = curr->next;
        }
        return nodes;
    }

    void printPlaylist() const {
        SongNode* curr = head;
        while (curr != nullptr) {
            cout << curr->name << " (" << curr->songId << ")";
            if (curr->next != nullptr) cout << " <-> ";
            curr = curr->next;
        }
        cout << " -> NULL\n";
    }
};

// ============================================================================
// SECTION 4: CIRCULAR LINKED LIST (Repeat Playlist Mode)
// - tail->next == head and head->prev == tail
// - Seamless wrap-around on Next and Previous
// ============================================================================
class CircularLinkedList {
public:
    SongNode* head = nullptr;
    SongNode* tail = nullptr;
    SongNode* current = nullptr;
    int length = 0;

    ~CircularLinkedList() {
        if (head == nullptr) return;
        SongNode* curr = head;
        for (int i = 0; i < length; ++i) {
            SongNode* nxt = curr->next;
            delete curr;
            curr = nxt;
        }
    }

    SongNode* append(const string& id, const string& name, const string& artist, int dur = 200) {
        SongNode* node = new SongNode(id, name, artist, dur);
        if (head == nullptr) {
            head = tail = current = node;
            node->next = node;
            node->prev = node;
        } else {
            node->prev = tail;
            node->next = head;
            tail->next = node;
            head->prev = node;
            tail = node;
        }
        length++;
        return node;
    }

    SongNode* nextSong() {
        if (current != nullptr) {
            current = current->next;
            return current;
        }
        return nullptr;
    }

    SongNode* previousSong() {
        if (current != nullptr) {
            current = current->prev;
            return current;
        }
        return nullptr;
    }

    void reverse() {
        if (head == nullptr || length <= 1) return;
        SongNode* curr = head;
        for (int i = 0; i < length; ++i) {
            SongNode* nxt = curr->next;
            swap(curr->next, curr->prev);
            curr = nxt;
        }
        swap(head, tail);
    }
};

// ============================================================================
// SECTION 5: FLOYD'S FAST & SLOW POINTERS (Cycle Detection)
// - slow moves 1 step, fast moves 2 steps
// - Time: O(n), Space: O(1)
// ============================================================================
pair<bool, SongNode*> detectCycle(SongNode* head) {
    SongNode* slow = head;
    SongNode* fast = head;

    while (fast != nullptr && fast->next != nullptr) {
        slow = slow->next;
        fast = fast->next->next;

        if (slow == fast) {
            SongNode* entry = head;
            while (entry != slow) {
                entry = entry->next;
                slow = slow->next;
            }
            return {true, entry};
        }
    }
    return {false, nullptr};
}

// ============================================================================
// SECTION 6: SHUFFLE (FISHER-YATES) VS SEQUENTIAL PLAYBACK COMPARISON
// ============================================================================
void compareShuffleVsSequential(const vector<SongNode*>& sequential, const string& anchorId = "") {
    int n = static_cast<int>(sequential.size());
    if (n <= 1) {
        cout << "Need at least 2 songs to compare playback modes.\n";
        return;
    }

    vector<SongNode*> shuffled = sequential;
    int startIdx = 0;

    if (!anchorId.empty()) {
        for (int i = 0; i < n; ++i) {
            if (shuffled[i]->songId == anchorId) {
                swap(shuffled[0], shuffled[i]);
                startIdx = 1;
                break;
            }
        }
    }

    mt19937 rng(42); // Deterministic seed for reproducible demo
    for (int i = n - 1; i > startIdx; --i) {
        uniform_int_distribution<int> dist(startIdx, i);
        int j = dist(rng);
        swap(shuffled[i], shuffled[j]);
    }

    unordered_map<string, int> indexMap;
    for (int i = 0; i < n; ++i) {
        indexMap[sequential[i]->songId] = i;
    }

    int seqTotalHops = n - 1;
    int shuffleTotalHops = 0;
    int maxJump = 0;

    for (int i = 0; i < n - 1; ++i) {
        int hop = abs(indexMap[shuffled[i + 1]->songId] - indexMap[shuffled[i]->songId]);
        shuffleTotalHops += hop;
        maxJump = max(maxJump, hop);
    }

    cout << "\n--- Shuffle vs Sequential Playback Comparison ---\n";
    cout << "Sequential Order : ";
    for (int i = 0; i < n; ++i) cout << sequential[i]->name << (i + 1 < n ? " -> " : "\n");

    cout << "Shuffled Order   : ";
    for (int i = 0; i < n; ++i) cout << shuffled[i]->name << (i + 1 < n ? " -> " : "\n");

    cout << "Sequential Total Pointer Hops : " << seqTotalHops << " (Avg: 1.00 hop/step)\n";
    cout << "Shuffle Total List Jumps      : " << shuffleTotalHops
         << " (Avg: " << static_cast<double>(shuffleTotalHops) / (n - 1)
         << " nodes/step, Max Jump: " << maxJump << ")\n";
}

// ============================================================================
// SECTION 7: MAIN DRIVER & INTERACTIVE DEMO
// ============================================================================
int main() {
    cout << "=== CHAIN-G: C++ Linked List Music Playlist Manager ===\n\n";

    // 1. Singly Linked List Demo (Forward-Only)
    cout << "[1] Singly Linked List:\n";
    SinglyLinkedList sll;
    sll.append("S-101", "Song A", "Artist 1");
    sll.append("S-102", "Song B", "Artist 2");
    sll.append("S-103", "Song C", "Artist 3");
    sll.printPlaylist();
    cout << "Next -> " << sll.nextSong()->name << "\n";
    cout << "Prev -> " << (sll.previousSong() ? sll.previousSong()->name : "BLOCKED (No prev pointer)") << "\n\n";

    // 2. Doubly Linked List Demo (Bidirectional + Reversal)
    cout << "[2] Doubly Linked List:\n";
    DoublyLinkedList dll;
    dll.append("S-101", "Song A", "Artist 1");
    dll.append("S-102", "Song B", "Artist 2");
    dll.append("S-103", "Song C", "Artist 3");
    dll.append("S-104", "Song D", "Artist 4");
    dll.printPlaylist();

    cout << "Playing: " << dll.current->name << "\n";
    cout << "Next -> " << dll.nextSong()->name << "\n";
    cout << "Prev -> " << dll.previousSong()->name << "\n";

    dll.insertAfterCurrent("S-105", "Play Next Track", "Artist 5");
    cout << "After insertAfterCurrent: ";
    dll.printPlaylist();

    dll.reverse();
    cout << "After In-Place Reversal: ";
    dll.printPlaylist();

    // 3. Circular Linked List + Floyd's Cycle Detection
    cout << "\n[3] Circular Linked List & Floyd's Cycle Detection:\n";
    CircularLinkedList cll;
    cll.append("S-201", "Loop Track 1", "DJ C++");
    cll.append("S-202", "Loop Track 2", "DJ C++");
    cll.append("S-203", "Loop Track 3", "DJ C++");

    auto [hasCycleLinear, entryLinear] = detectCycle(dll.head);
    cout << "Doubly List Cycle Detected? " << (hasCycleLinear ? "YES" : "NO") << "\n";

    auto [hasCycleCircular, entryCircular] = detectCycle(cll.head);
    cout << "Circular List Cycle Detected? " << (hasCycleCircular ? "YES" : "NO");
    if (entryCircular != nullptr) cout << " (Entry: " << entryCircular->name << ")";
    cout << "\n";

    // 3b. Single-Song Repeat Mode (1-Node Self-Loop)
    CircularLinkedList repeatOneList;
    repeatOneList.append("S-301", "Solo Anthem", "Artist Solo");
    cout << "Single-Song Repeat Self-Loop? "
         << (repeatOneList.current->next == repeatOneList.current ? "YES (current->next == current)" : "NO")
         << "\n";
    cout << "Next on Repeat One -> " << repeatOneList.nextSong()->name << "\n";

    // 4. Shuffle vs Sequential Comparison
    compareShuffleVsSequential(dll.toVector(), dll.current->songId);

    return 0;
}
