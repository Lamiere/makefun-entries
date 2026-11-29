// Native Myers diff for makefun-diff 1.0.0 (N-API addon).
// Same algorithm and exact tie-break as solve.js (the pure-JS version), but in
// C++: tight integer loops, no GC, no interpreter overhead. The entry loads
// this .node file when it can and falls back to solve.js when it cannot, so a
// machine that cannot load it still answers correctly (just slower).
//
// Build (Node 22 compatible, N-API 8):
//   g++ -std=c++17 -O3 -DNAPI_VERSION=8 -I/usr/include/node -shared -fPIC \
//       -static-libstdc++ diff.cc -o diff.node
// The .node is a Linux x86-64 binary; it is loaded only on that platform.
//
// Lines are compared by (length, 64-bit FNV-1a hash) with a memcmp verify on
// a hash match, so a hash collision can never change the answer. All work is
// on the JS strings' UTF-16 code units, exactly as the reference compares
// them. Deterministic: no clock, no randomness.

#define NAPI_VERSION 8
#include <node_api.h>
#include <cstdint>
#include <cstring>
#include <string>
#include <vector>

namespace {

// ---- lines: (start, len) in UTF-16 code units, len includes the '\n' ----
struct Line {
  uint32_t start;
  uint32_t len;
  uint64_t hash;
};

static uint64_t fnv1a(const char16_t *p, uint32_t len) {
  uint64_t h = 1469598103934665603ULL;
  for (uint32_t i = 0; i < len; i++) {
    h ^= (uint64_t)p[i];
    h *= 1099511628211ULL;
  }
  return h;
}

static std::vector<Line> tokenize(const char16_t *text, uint32_t n) {
  std::vector<Line> lines;
  lines.reserve(n / 32 + 1);
  uint32_t start = 0;
  for (uint32_t i = 0; i < n; i++) {
    if (text[i] == 0x000A) {
      uint32_t len = i + 1 - start;
      lines.push_back({start, len, fnv1a(text + start, len)});
      start = i + 1;
    }
  }
  if (start < n) {
    uint32_t len = n - start;
    lines.push_back({start, len, fnv1a(text + start, len)});
  }
  return lines;
}

// Two lines are equal when same length, same hash, and memcmp confirms it.
static inline bool lineEq(const char16_t *t1, const Line &a, const char16_t *t2, const Line &b) {
  if (a.len != b.len || a.hash != b.hash) return false;
  return std::memcmp(t1 + a.start, t2 + b.start, (size_t)a.len * 2) == 0;
}

// ---- Myers on line ids (here: line indices, compared by content) ----
// We do not intern; the snake compares lines by (len, hash, memcmp).
struct Ctx {
  const char16_t *at;
  const char16_t *bt;
  const std::vector<Line> *A;
  const std::vector<Line> *B;
  int N;
  int M;
  inline bool eq(int i, int j) const {
    return lineEq(at, (*A)[i], bt, (*B)[j]);
  }
};

static const int32_t UNDEF = 1000000000;

struct Run {
  char kind; // '=', '-', '+'
  int count;
};

// Myers forward + backtrack, returning the runs for the middle part.
// Mirrors the pure-JS version (and the reference) exactly.
static std::vector<Run> myersRuns(const Ctx &c) {
  const int N = c.N;
  const int M = c.M;
  // Flat V storage: Vs[d] starts at d*(d+1)/2, length d+1.
  std::vector<int32_t> flat;
  flat.reserve(1024);
  auto off = [](int d) -> size_t { return (size_t)d * (d + 1) / 2; };
  auto ensure = [&](size_t need) {
    if (flat.size() < need) flat.resize(need * 2 + 16);
  };
  // d = 0
  int x = -1;
  int y = -1;
  while (x + 1 < N && y + 1 < M && c.eq(x + 1, y + 1)) {
    x++;
    y++;
  }
  ensure(1);
  flat[0] = x;
  int D = 0;
  int finalJ = 0;
  bool done = (x + 1 >= N && y + 1 >= M);
  const int maxD = N + M;
  for (int d = 1; !done && d <= maxD; d++) {
    ensure(off(d) + d + 1);
    const size_t base = off(d);
    const size_t pbase = off(d - 1);
    bool found = false;
    int foundJ = 0;
    // j = 0 (k = -d): only insertion from Vp[0].
    {
      const int j = 0;
      const int k = -d;
      const int32_t xIns = flat[pbase + 0];
      if (xIns - k < M) {
        int xx = xIns;
        int yy = xx - k;
        while (xx + 1 < N && yy + 1 < M && c.eq(xx + 1, yy + 1)) {
          xx++;
          yy++;
        }
        flat[base + j] = xx;
        if (xx + 1 >= N && yy + 1 >= M) {
          found = true;
          foundJ = j;
        }
      } else {
        flat[base + j] = UNDEF;
      }
    }
    if (!found) {
      int k = 2 - d;
      for (int j = 1; j < d; j++, k += 2) {
        const int32_t xDel = flat[pbase + j - 1];
        const int32_t xIns = flat[pbase + j];
        const int byDel = (xDel + 1 < N) ? xDel + 1 : -2;
        const int byIns = (xIns - k < M) ? xIns : -2;
        if (byDel == -2 && byIns == -2) {
          flat[base + j] = UNDEF;
          continue;
        }
        int xx = (byDel >= byIns) ? byDel : byIns;
        int yy = xx - k;
        while (xx + 1 < N && yy + 1 < M && c.eq(xx + 1, yy + 1)) {
          xx++;
          yy++;
        }
        flat[base + j] = xx;
        if (xx + 1 >= N && yy + 1 >= M) {
          found = true;
          foundJ = j;
          break;
        }
      }
    }
    if (!found) {
      const int j = d;
      const int k = d;
      const int32_t xDel = flat[pbase + d - 1];
      if (xDel + 1 < N) {
        int xx = xDel + 1;
        int yy = xx - k;
        while (xx + 1 < N && yy + 1 < M && c.eq(xx + 1, yy + 1)) {
          xx++;
          yy++;
        }
        flat[base + j] = xx;
        if (xx + 1 >= N && yy + 1 >= M) {
          found = true;
          foundJ = j;
        }
      } else {
        flat[base + j] = UNDEF;
      }
    }
    if (found) {
      D = d;
      finalJ = foundJ;
      done = true;
    }
  }
  // ---- backtrack ----
  std::vector<Run> rev;
  auto push = [&](char kind, int count) {
    if (count <= 0) return;
    if (!rev.empty() && rev.back().kind == kind) rev.back().count += count;
    else rev.push_back({kind, count});
  };
  int j = finalJ;
  for (int d = D; d >= 1; d--) {
    const int k = 2 * j - d;
    const int xx = flat[off(d) + j];
    int prevJ;
    bool isDel;
    if (j == 0) {
      prevJ = 0;
      isDel = false;
    } else if (j == d) {
      prevJ = d - 1;
      isDel = true;
    } else {
      const int32_t xDel = flat[off(d - 1) + j - 1];
      const int32_t xIns = flat[off(d - 1) + j];
      const int byDel = (xDel + 1 < N) ? xDel + 1 : -2;
      const int byIns = (xIns - k < M) ? xIns : -2;
      if (byDel >= byIns) {
        prevJ = j - 1;
        isDel = true;
      } else {
        prevJ = j;
        isDel = false;
      }
    }
    const int xPrev = flat[off(d - 1) + prevJ];
    const int xEdit = isDel ? xPrev + 1 : xPrev;
    push('=', xx - xEdit);
    push(isDel ? '-' : '+', 1);
    j = prevJ;
  }
  push('=', flat[0] + 1);
  std::vector<Run> runs(rev.rbegin(), rev.rend());
  return runs;
}

static void written(std::u16string &out, char op, const char16_t *text, const Line &ln) {
  out.push_back((char16_t)op);
  out.append(reinterpret_cast<const char16_t *>(text + ln.start), ln.len);
  if (ln.len == 0 || text[ln.start + ln.len - 1] != 0x000A) {
    out.push_back(u'\n');
    out.push_back(u'%');
    out.push_back(u'\n');
  }
}

// The patch for { old, new } as a UTF-16 string.
static std::u16string diffPatch(const char16_t *oldT, uint32_t oldN, const char16_t *newT, uint32_t newN) {
  std::vector<Line> A = tokenize(oldT, oldN);
  std::vector<Line> B = tokenize(newT, newN);
  const int n = (int)A.size();
  const int m = (int)B.size();
  // Common prefix, then common suffix of what is left (by line content).
  int prefix = 0;
  while (prefix < n && prefix < m && lineEq(oldT, A[prefix], newT, B[prefix])) prefix++;
  int suffix = 0;
  while (suffix < n - prefix && suffix < m - prefix &&
         lineEq(oldT, A[n - 1 - suffix], newT, B[m - 1 - suffix]))
    suffix++;
  Ctx c{oldT, newT, &A, &B, n - prefix - suffix, m - prefix - suffix};
  // The middle lines are A[prefix .. n-suffix), B[prefix .. m-suffix). Build a
  // sub-context over them by offsetting the line vectors.
  std::vector<Line> Am(A.begin() + prefix, A.begin() + (n - suffix));
  std::vector<Line> Bm(B.begin() + prefix, B.begin() + (m - suffix));
  Ctx cm{oldT, newT, &Am, &Bm, (int)Am.size(), (int)Bm.size()};
  std::vector<Run> runs;
  if (prefix > 0) runs.push_back({'=', prefix});
  std::vector<Run> mid = myersRuns(cm);
  runs.insert(runs.end(), mid.begin(), mid.end());
  if (suffix > 0) runs.push_back({'=', suffix});

  struct Change {
    int o, p, dels, ins;
  };
  std::vector<Change> changes;
  int o = 0, p = 0, deleted = 0, inserted = 0;
  for (const auto &r : runs) {
    if (r.kind == '=') {
      o += r.count;
      p += r.count;
      continue;
    }
    Change *ch = nullptr;
    if (!changes.empty()) {
      Change &last = changes.back();
      if (last.o + last.dels == o && last.p + last.ins == p) ch = &last;
    }
    if (!ch) {
      changes.push_back({o, p, 0, 0});
      ch = &changes.back();
    }
    if (r.kind == '-') {
      ch->dels += r.count;
      o += r.count;
      deleted += r.count;
    } else {
      ch->ins += r.count;
      p += r.count;
      inserted += r.count;
    }
  }
  const int CONTEXT = 3;
  std::vector<std::vector<Change>> hunks;
  for (const auto &ch : changes) {
    if (!hunks.empty()) {
      auto &h = hunks.back();
      const Change &prev = h.back();
      if (ch.o - (prev.o + prev.dels) <= 2 * CONTEXT) {
        h.push_back(ch);
        continue;
      }
    }
    hunks.push_back({ch});
  }
  std::u16string out;
  {
    std::string head = "makefun-diff/1 old=" + std::to_string(n) + " new=" + std::to_string(m) +
                       " hunks=" + std::to_string(hunks.size()) +
                       " deleted=" + std::to_string(deleted) +
                       " inserted=" + std::to_string(inserted) + "\n";
    out.assign(head.begin(), head.end());
  }
  for (const auto &h : hunks) {
    const Change &first = h.front();
    const Change &last = h.back();
    const int oldStart = first.o - CONTEXT > 0 ? first.o - CONTEXT : 0;
    const int newStart = first.p - (first.o - oldStart);
    int after = CONTEXT;
    if (after > n - (last.o + last.dels)) after = n - (last.o + last.dels);
    const int oldEnd = last.o + last.dels + after;
    const int newEnd = last.p + last.ins + after;
    std::string hdr = "@ " + std::to_string(oldStart + 1) + " " + std::to_string(oldEnd - oldStart) + " " +
                      std::to_string(newStart + 1) + " " + std::to_string(newEnd - newStart) + "\n";
    out.append(hdr.begin(), hdr.end());
    int at = oldStart;
    for (const auto &ch : h) {
      for (; at < ch.o; at++) written(out, '=', oldT, A[at]);
      for (int i = 0; i < ch.dels; i++) written(out, '-', oldT, A[ch.o + i]);
      for (int i = 0; i < ch.ins; i++) written(out, '+', newT, B[ch.p + i]);
      at = ch.o + ch.dels;
    }
    for (; at < oldEnd; at++) written(out, '=', oldT, A[at]);
  }
  return out;
}

// ---- N-API binding ----
static napi_value Run(napi_env env, napi_callback_info info) {
  size_t argc = 1;
  napi_value argv[1];
  if (napi_get_cb_info(env, info, &argc, argv, nullptr, nullptr) != napi_ok || argc < 1) {
    napi_throw_type_error(env, nullptr, "run(input) needs { old, new }");
    return nullptr;
  }
  napi_value input = argv[0];
  napi_value oldV, newV;
  if (napi_get_named_property(env, input, "old", &oldV) != napi_ok ||
      napi_get_named_property(env, input, "new", &newV) != napi_ok) {
    napi_throw_type_error(env, nullptr, "makefun-diff: the input is { old, new }, two strings");
    return nullptr;
  }
  napi_valuetype t1, t2;
  napi_typeof(env, oldV, &t1);
  napi_typeof(env, newV, &t2);
  if (t1 != napi_string || t2 != napi_string) {
    napi_throw_type_error(env, nullptr, "makefun-diff: the input is { old, new }, two strings");
    return nullptr;
  }
  size_t oldLen = 0, newLen = 0;
  napi_get_value_string_utf16(env, oldV, nullptr, 0, &oldLen);
  napi_get_value_string_utf16(env, newV, nullptr, 0, &newLen);
  std::vector<char16_t> oldBuf(oldLen + 1), newBuf(newLen + 1);
  napi_get_value_string_utf16(env, oldV, oldBuf.data(), oldLen + 1, &oldLen);
  napi_get_value_string_utf16(env, newV, newBuf.data(), newLen + 1, &newLen);
  std::u16string patch = diffPatch(oldBuf.data(), (uint32_t)oldLen, newBuf.data(), (uint32_t)newLen);
  napi_value result;
  napi_create_string_utf16(env, patch.data(), patch.size(), &result);
  return result;
}

static napi_value Init(napi_env env, napi_value exports) {
  napi_value fn;
  napi_create_function(env, "run", NAPI_AUTO_LENGTH, Run, nullptr, &fn);
  napi_set_named_property(env, exports, "run", fn);
  return exports;
}

NAPI_MODULE(NODE_GYP_MODULE_NAME, Init)

} // namespace
