import json, math, os, sys

def med(a):
    s = sorted(a); n = len(s)
    return s[n // 2] if n % 2 else 0.5 * (s[n // 2 - 1] + s[n // 2])

def wmean(ws):
    sw = sum(w for _, _, w in ws)
    return sum(z * w for _, z, w in ws) / sw if sw else 0.0

def _bic(sse, p, n):
    return n * math.log(max(sse, 1e-12) / n) + p * math.log(max(n, 2))

def _sse_const(S):
    n, sy, syy = S[0], S[2], S[5]
    return syy - sy * sy / n if n > 0 else 0.0

def _sse_lin(S):
    n, st, sy, stt, sty, syy = S
    if n <= 0:
        return 0.0
    scc = stt - st * st / n
    if scc <= 0:
        return _sse_const(S)
    scz = sty - st * sy / n
    szz = syy - sy * sy / n
    return szz - scz * scz / scc

def solve(t, v):
    y = [math.log(x) for x in v]
    n = len(y)
    # ---- floor: Otsu split on log values, refined inside the low cluster ----
    s = sorted(y)
    ps = [0.0]
    for x in s:
        ps.append(ps[-1] + x)
    tot = ps[n]
    bg, bi = -1.0, -1
    for i in range(1, n):
        m0 = ps[i] / i; m1 = (tot - ps[i]) / (n - i)
        b = i * (n - i) * (m0 - m1) * (m0 - m1)
        if b > bg:
            bg, bi = b, i
    act = list(range(n))
    if bi > 0:
        thr = 0.5 * (s[bi - 1] + s[bi])
        lo = [i for i in range(n) if y[i] < thr]
        hi = [i for i in range(n) if y[i] >= thr]
        if len(lo) >= 2 and len(hi) >= 2:
            # if the low cluster is itself split by a big gap, only its
            # bottom part is floor; the rest is a genuine low level.
            # Both parts must be substantial: a lone extreme point below
            # the floor is a glitch, not a floor cluster of its own.
            sl = sorted(y[i] for i in lo)
            gl, gi = 0.8, -1
            for j in range(1, len(sl)):
                g = sl[j] - sl[j - 1]
                if g > gl:
                    gl, gi = g, j
            if gi >= 2 and len(sl) - gi >= 2:
                thr2 = 0.5 * (sl[gi - 1] + sl[gi])
                lo = [i for i in lo if y[i] < thr2]
                hi = [i for i in range(n) if y[i] >= thr2]
            sep = med([y[i] for i in hi]) - med([y[i] for i in lo])
            # interleaved? count low readings inside the middle 80% of the
            # high readings' time span. Using the min high time is fooled
            # by a single early outlier (it would make a whole pre-step
            # half look interleaved). A step's low readings all precede
            # the step, so none fall inside that span.
            ht = sorted(t[i] for i in hi)
            t10 = ht[len(ht) // 10] if ht else 0.0
            t90 = ht[(9 * len(ht)) // 10] if ht else 0.0
            after = sum(1 for i in lo if t10 <= t[i] <= t90)
            # a pure-prefix floor (inactive start, no low readings later)
            # is only a floor if the gap is huge (20x+): a step's pre
            # level is an active level, far closer to its post level
            if sep >= 0.8 and (after >= 2 or (after == 0 and sep >= 3.0)):
                act = hi
    # ---- rules A / B (glitches count as active) ----
    at = [t[i] for i in act]
    if len(act) < 15 or at[-1] - at[0] < 14:
        return "insufficient_data", None
    # ---- de-glitch for level estimation (Hampel-lite) ----
    # reference = median of up to 4 neighbours (2 each side): a mean of 2
    # is dragged down by a glitch next to a genuine spike reading
    ay = [y[i] for i in act]
    d = [ay[i + 1] - ay[i] for i in range(len(ay) - 1)]
    md = med(d)
    sig = 1.4826 * (med([abs(x - md) for x in d]) or 1e-9)
    cl = list(ay)
    for i in range(len(ay)):
        nb = [ay[j] for j in (i - 2, i - 1, i + 1, i + 2) if 0 <= j < len(ay)]
        if not nb:
            continue
        ref = med(nb)
        if abs(ay[i] - ref) > max(0.7, 5 * sig):
            cl[i] = ref
    av = [math.exp(x) for x in cl]
    # ---- windows (by count) with upper / lower / mean log ----
    m = len(at)
    W = max(6, min(60, m // 6))
    wins = []
    for j in range(W):
        a, b = j * m // W, (j + 1) * m // W
        if b <= a:
            continue
        seg = sorted(cl[a:b]); h = len(seg) // 2
        up = sum(seg[h:]) / max(1, len(seg) - h)
        lw = sum(seg[:h]) / max(1, h) if h else seg[0]
        wins.append((med(at[a:b]), up, lw, sum(seg) / len(seg),
                     sum(av[a:b]) / (b - a), b - a))
    W = len(wins)
    dbg = os.environ.get("VIB_DEBUG")
    # ---- scan: per series, per model, best split by SSE; pick by dBIC ----
    # candidates are tracked per kind: a t-failing model must not steal the
    # best slot from a valid one, and for a rise the value-space fit is the
    # physically correct model (a rise is linear in value)
    best_step = None  # (dbic, tstat, col, kind, k1, k2, shift, slope)
    best_rise = None
    best_rise_v = None
    for col in (1, 2, 3):
        P = [(0.0, 0.0, 0.0, 0.0, 0.0, 0.0)]
        for (c, up, lw, mn, vm, cnt) in wins:
            z = (up, lw, mn)[col - 1]
            w = float(cnt)
            p = P[-1]
            P.append((p[0] + w, p[1] + w * c, p[2] + w * z,
                      p[3] + w * c * c, p[4] + w * c * z, p[5] + w * z * z))
        tot = P[-1]
        sse_c0 = tot[5] - tot[2] * tot[2] / tot[0]
        scc0 = tot[3] - tot[1] * tot[1] / tot[0]
        scz0 = tot[4] - tot[1] * tot[2] / tot[0]
        sse_l0 = sse_c0 - (scz0 * scz0 / scc0 if scc0 > 0 else 0.0)
        bic0 = min(_bic(sse_c0, 1, W), _bic(sse_l0, 2, W))
        if dbg:
            print(f"  col{col} null sse_c={sse_c0:.3f} sse_l={sse_l0:.3f} bic0={bic0:.1f}", file=sys.stderr)
        for k in range(2, W - 2):
            A = P[k]
            B = tuple(tot[q] - P[k][q] for q in range(6))
            if A[0] <= 0 or B[0] <= 0:
                continue
            m1, m2 = A[2] / A[0], B[2] / B[0]
            s1 = A[5] - A[2] * A[2] / A[0]
            s2c = B[5] - B[2] * B[2] / B[0]
            shift = m2 - m1
            if shift > 0.07:
                sse = s1 + s2c
                db = bic0 - _bic(sse, 2, W)
                var = sse / max(1, W - 2)
                ts = shift / math.sqrt(var * (1.0 / A[0] + 1.0 / B[0])) if var > 0 else 0.0
                if dbg and db > 0:
                    print(f"  col{col} step k={k} shift={shift:.3f} dbic={db:.1f} t={ts:.1f}", file=sys.stderr)
                if ts >= 5.0 and (best_step is None or db > best_step[0]):
                    best_step = (db, ts, col, "step", k, k, shift, 0.0)
            scc = B[3] - B[1] * B[1] / B[0]
            if scc > 0:
                scz = B[4] - B[1] * B[2] / B[0]
                slope = scz / scc
                span = wins[-1][0] - wins[k][0]
                if slope > 0 and slope * span > 0.15:
                    sse = s1 + (s2c - slope * scz)
                    db = bic0 - _bic(sse, 3, W)
                    varl = sse / max(1, W - 3)
                    tsl = slope / math.sqrt(varl / scc) if varl > 0 else 0.0
                    if dbg and db > 0:
                        print(f"  col{col} rise k={k} slope={slope:.4f} dbic={db:.1f} t={tsl:.1f}", file=sys.stderr)
                    if tsl >= 5.0 and (best_rise is None or db > best_rise[0]):
                        best_rise = (db, tsl, col, "rise", k, k, shift, slope)
    # ---- value-space rise scan: a rise is linear in value, so fit
    # constant-pre + linear-post on the window value means (col 4),
    # scoring by relative error (scale-free for multiplicative noise) ----
    Pv = [(0.0, 0.0, 0.0, 0.0, 0.0, 0.0)]
    for w in wins:
        c, vm = w[0], w[4]
        p = Pv[-1]
        Pv.append((p[0] + 1, p[1] + c, p[2] + vm, p[3] + c * c,
                   p[4] + c * vm, p[5] + vm * vm))
    totv = Pv[-1]
    pre_v = totv[2] / totv[0]
    sse_cv = sum(((w[4] - pre_v) / pre_v) ** 2 for w in wins)
    scc_v = totv[3] - totv[1] * totv[1] / totv[0]
    sse_lv = sse_cv
    if scc_v > 0:
        b_v = (totv[4] - totv[1] * totv[2] / totv[0]) / scc_v
        a_v = (totv[2] - b_v * totv[1]) / totv[0]
        sse_lv = sum(((w[4] - (a_v + b_v * w[0])) / (a_v + b_v * w[0])) ** 2
                    if (a_v + b_v * w[0]) > 0 else 1.0 for w in wins)
    bic0v = min(_bic(sse_cv, 1, W), _bic(sse_lv, 2, W))
    for k in range(2, W - 2):
        A = Pv[k]
        B = tuple(totv[q] - Pv[k][q] for q in range(6))
        if A[0] <= 0 or B[0] <= 0:
            continue
        pre = A[2] / A[0]
        sse = sum(((wins[i][4] - pre) / pre) ** 2 for i in range(k))
        n2, st2, sv2, stt2, stv2, svv2 = B
        scc2 = stt2 - st2 * st2 / n2 if n2 > 0 else 0.0
        if scc2 <= 0:
            continue
        b2 = (stv2 - st2 * sv2 / n2) / scc2
        a2 = (sv2 - b2 * st2) / n2
        for i in range(k, W):
            fit = a2 + b2 * wins[i][0]
            sse += ((wins[i][4] - fit) / fit) ** 2 if fit > 0 else 1.0
        span = wins[-1][0] - wins[k][0]
        if b2 > 0 and b2 * span > 0.15 * pre:
            db = bic0v - _bic(sse, 3, W)
            sse_abs = svv2 - 2 * a2 * sv2 - 2 * b2 * stv2 + n2 * a2 * a2 + \
                      2 * a2 * b2 * st2 + b2 * b2 * stt2
            varl = sse_abs / max(1, n2 - 2)
            tsl = b2 / math.sqrt(varl / scc2) if varl > 0 and scc2 > 0 else 0.0
            if dbg and db > 0:
                print(f"  col4 vrise k={k} slope={b2:.4f} dbic={db:.1f} t={tsl:.1f}", file=sys.stderr)
            if tsl >= 5.0 and (best_rise_v is None or db > best_rise_v[0]):
                best_rise_v = (db, tsl, 4, "rise", k, k, 0.0, b2)
    if best_rise_v is not None:
        best_rise = best_rise_v
    cands = [c for c in (best_step, best_rise) if c is not None]
    best = max(cands, key=lambda c: c[0]) if cands else None
    if dbg:
        print(f"  BEST {best}", file=sys.stderr)
    if best is None or best[0] < 10.0 or best[1] < 5.0:
        # no step/rise found: a brief spike may still hide here
        sp = spike_test(at, cl)
        if sp is not None:
            return confirm(t, at, cl, sig, sp, "spike_recovery")
        return tail_check(t, y, at, cl, sig) or ("no_change", None)
    db, ts, col, kind, k1, k2, shift, slope = best
    zser = [w[col] for w in wins] if col <= 3 else [math.log(w[4]) for w in wins]
    # a peak mid-series with the end back near the pre level is a spike,
    # whatever the winning scan model was (slow recoveries fool the scans)
    sp = spike_test(at, cl)
    if sp is not None:
        return confirm(t, at, cl, sig, sp, "spike_recovery")
    L0 = wmean([(0, z, w[5]) for z, w in zip(zser[:k1], wins[:k1])])
    post = zser[k1:]
    pk = max(post)
    for j in range(len(post) - 1):
        pk = max(pk, 0.5 * (post[j] + post[j + 1]))
    elev = pk - L0
    if kind == "rise":
        # early level skips the first post window when there are enough
        # post windows: it may hold a ramp, which would fake a still-rising
        # post level. With a short post there is nothing else to use.
        if len(post) >= 4:
            eidx = list(range(1, min(3, len(post))))
        else:
            eidx = [0]
        early = wmean([(0, z, w[5]) for z, w in zip([post[i] for i in eidx], [wins[k1 + i] for i in eidx])]) if eidx else post[0]
        late = wmean([(0, z, w[5]) for z, w in zip(post[-2:], wins[len(wins) - 2:])])
        if os.environ.get("VIB_DEBUG"):
            print(f"  rise guard k1={k1} npost={len(post)} early={early:.3f} late={late:.3f} diff={late-early:.3f}", file=sys.stderr)
        if late - early < 0.08:
            on = refine_onset(at, cl, av, wins, k1, "step", L0, elev)
            return confirm(t, at, cl, sig, on, "step_stable")
        on = refine_onset(at, cl, av, wins, k1, "rise", L0, elev)
        # the raw-point hinge and the window-level split have opposite
        # biases on bimodal / noisy series (one early, one late); averaging
        # them cancels the bias without hurting clean linear rises
        h_win = 0.5 * (wins[k1 - 1][0] + wins[k1][0]) if k1 > 0 else wins[k1][0]
        on = 0.5 * (on + h_win)
        return confirm(t, at, cl, sig, on, "sustained_rise")
    on = refine_onset(at, cl, av, wins, k1, "step", L0, elev)
    return confirm(t, at, cl, sig, on, "step_stable")

def spike_test(at, cl):
    """Peak-based spike detection on the raw cleaned points.
    Returns the onset time, or None. A genuine spike has its peak
    mid-series and the end recovered toward the pre level; a step or a
    rise peaks at the end instead."""
    n = len(at)
    if n < 12:
        return None
    sm = [0.5 * (cl[i] + cl[i + 1]) for i in range(n - 1)]
    p = max(range(len(sm)), key=lambda i: sm[i])
    pk = p if cl[p] >= cl[p + 1] else p + 1
    if pk < 3 or pk > n - 4:
        return None
    third = max(3, n // 3)
    pre = [cl[i] for i in range(third) if abs(i - pk) > 2]
    # the end level is the last fifth of readings, not the last third: for
    # a late rise the last third still holds pre-rise baseline, which
    # would fake a recovery and misclassify the rise as a spike. The
    # last fifth is still a stable median (unlike the last few points).
    nend = max(5, n // 5)
    end = [cl[i] for i in range(n - nend, n) if abs(i - pk) > 2]
    if len(pre) < 3 or len(end) < 3:
        return None
    L0 = med(pre)
    Lend = med(end)
    elev = sm[p] - L0
    # the elevation must clear the series' own spread: a bimodal level or
    # a cycle peak is not a spike, however high it looks in absolute terms
    spread = 1.4826 * (med([abs(x - L0) for x in pre]) or 1e-9)
    if os.environ.get("VIB_DEBUG"):
        print(f"  spike pk={pk} t={at[pk]:.1f} L0={L0:.2f} Lend={Lend:.2f} elev={elev:.2f} recov={sm[p]-Lend:.2f} need={0.55*elev:.2f} spread={spread:.2f}", file=sys.stderr)
    if elev < max(0.3, 2.0 * spread):
        return None
    if sm[p] - Lend < 0.55 * elev:
        return None
    thr = L0 + 0.5 * elev
    lo = pk
    while lo > 0 and cl[lo - 1] > thr:
        lo -= 1
    hi = pk
    while hi < n - 1 and cl[hi + 1] > thr:
        hi += 1
    if os.environ.get("VIB_DEBUG"):
        print(f"  spike run cand lo={lo} hi={hi} n={hi-lo+1} span={at[hi]-at[lo]:.2f} thr={thr:.2f}", file=sys.stderr)
    # a genuine spike is multi-reading over multiple days: at least 3
    # readings, or at least 2 days of them. Two adjacent glitches are
    # neither (they are also mostly removed by the Hampel cleaning).
    if hi - lo + 1 < 2 or (hi - lo + 1 < 3 and at[hi] - at[lo] < 2.0):
        return None
    if os.environ.get("VIB_DEBUG"):
        print(f"  spike run=[{at[lo]:.1f},{at[hi]:.1f}] n={hi-lo+1}", file=sys.stderr)
    if lo > 0:
        return 0.5 * (at[lo - 1] + at[lo])
    return at[lo]

def refine_onset(at, cl, av, wins, k, kind, L0, elev):
    # fit over the FULL series (a narrow range loses the global pre/post
    # levels and biases the hinge); candidates restricted to a band of
    # +-3 windows around the scan's split
    blo = wins[max(0, k - 3)][0]
    bhi = wins[min(len(wins) - 1, k + 3)][0]
    n = len(at)
    if kind == "rise":
        # the rise is linear in value, not in log: constant-pre + linear-post
        # in value space. Weights 1/smoothed-level^2 approximate the
        # relative-error (scale-free) likelihood, so the hinge is O(n).
        s = []
        for i in range(n):
            a, b = max(0, i - 3), min(n, i + 4)
            s.append(sum(av[a:b]) / (b - a))
        P = [(0.0, 0.0, 0.0, 0.0, 0.0, 0.0)]
        for tt, vv, ss in zip(at, av, s):
            w = 1.0 / (ss * ss) if ss > 0 else 1.0
            p = P[-1]
            P.append((p[0] + w, p[1] + w * tt, p[2] + w * tt * tt,
                      p[3] + w * vv, p[4] + w * tt * vv, p[5] + w * vv * vv))
        tot = P[-1]
        best = None
        for j in range(2, n - 1):
            mid = 0.5 * (at[j - 1] + at[j])
            if mid < blo or mid > bhi:
                continue
            A = P[j]
            B = tuple(tot[q] - P[j][q] for q in range(6))
            sse = _wsse_const(A) + _wsse_lin(B)
            if best is None or sse < best[0]:
                best = (sse, j)
        if best is None:
            return 0.5 * (wins[k - 1][0] + wins[k][0])
        j = best[1]
        on = 0.5 * (at[j - 1] + at[j])
        if os.environ.get("VIB_DEBUG"):
            print(f"  refine kind=rise band=[{blo:.1f},{bhi:.1f}] j={j} onset={on:.2f} bracket=[{at[j-1]:.2f},{at[j]:.2f}]", file=sys.stderr)
        return on
    # step: constant-pre + constant-post in log space (a step is a
    # multiplicative jump, so log-constant is exact)
    P = [(0.0, 0.0, 0.0, 0.0, 0.0, 0.0)]
    for (tt, yy) in zip(at, cl):
        p = P[-1]
        P.append((p[0] + 1, p[1] + tt, p[2] + yy,
                  p[3] + tt * tt, p[4] + tt * yy, p[5] + yy * yy))
    tot = P[-1]
    best = None
    for j in range(2, n - 1):
        mid = 0.5 * (at[j - 1] + at[j])
        if mid < blo or mid > bhi:
            continue
        A = P[j]
        B = tuple(tot[q] - P[j][q] for q in range(6))
        sse = _sse_const(A) + _sse_const(B)
        if best is None or sse < best[0]:
            best = (sse, j)
    if best is None:
        return 0.5 * (wins[k - 1][0] + wins[k][0])
    j = best[1]
    on = 0.5 * (at[j - 1] + at[j])
    if os.environ.get("VIB_DEBUG"):
        print(f"  refine kind=step band=[{blo:.1f},{bhi:.1f}] j={j} onset={on:.2f} bracket=[{at[j-1]:.2f},{at[j]:.2f}]", file=sys.stderr)
    return on

def _wsse_const(S):
    W_, Wv, Wvv = S[0], S[3], S[5]
    return Wvv - Wv * Wv / W_ if W_ > 0 else 0.0

def _wsse_lin(S):
    W_, Wt, Wtt, Wv, Wtv, Wvv = S
    den = W_ * Wtt - Wt * Wt
    if den <= 0:
        return _wsse_const(S)
    b = (W_ * Wtv - Wt * Wv) / den
    a = (Wv - b * Wt) / W_
    return Wvv - 2 * a * Wv - 2 * b * Wtv + a * a * W_ + 2 * a * b * Wt + b * b * Wtt

def confirm(t, at, cl, sig, on, label):
    pre = [x for x in at if x < on]
    post = [x for x in at if x >= on]
    if os.environ.get("VIB_DEBUG"):
        print(f"  confirm {label} on={on:.2f} pre_n={len(pre)} pre_span={(pre[-1]-pre[0]) if len(pre)>1 else 0:.1f} post_n={len(post)} post_span={(post[-1]-post[0]) if len(post)>1 else 0:.1f}", file=sys.stderr)
    if len(pre) >= 6 and len(post) >= 7 and pre[-1] - pre[0] >= 10 and post[-1] - post[0] >= 14:
        return label, min(max(on, t[0]), t[-1])
    # unconfirmed candidate: maybe a tail departure (rule C), else no change
    return tail_check(t, None, at, cl, sig) or ("no_change", None)

def tail_check(t, y, at, cl, sig):
    # rule C: clear upward departure only at the very end, 2-5 elevated readings.
    # The departure is judged against the readings immediately before the tail
    # (a genuine earlier step leaves the tail level with its predecessors).
    m = len(at)
    if m < 15:
        return None
    for j in range(max(1, m - 5), m):
        tail = cl[j:]
        if len(tail) < 2 or len(tail) > 5:
            continue
        prev = cl[max(0, j - 10):j]
        if len(prev) < 3:
            continue
        if med(tail) - med(prev) < max(0.25, 3 * sig):
            continue
        mid = 0.5 * (at[j - 1] + at[j]) if j > 0 else at[j]
        if at[-1] - mid >= 7:
            continue
        # exceptions: return to an earlier high regime, or a transient that decays
        early = med(cl[: max(6, m // 4)])
        if abs(med(tail) - early) < 0.15:
            return ("no_change", None)
        if tail[-1] - med(prev) < 0.15:
            return ("no_change", None)
        return ("insufficient_data", None)
    return None

def main():
    inp = os.environ.get("MAKEFUN_INPUT_DIR", "/input")
    outp = os.environ.get("MAKEFUN_OUTPUT_DIR", "/output")
    os.makedirs(outp, exist_ok=True)
    if len(sys.argv) > 2:
        files = [(sys.argv[1], sys.argv[2])]
    else:
        files = [(os.path.join(inp, f), os.path.join(outp, f[:-3] + ".out"))
                 for f in sorted(os.listdir(inp)) if f.endswith(".in")]
    for src, dst in files:
        with open(src, encoding="utf-8") as fh:
            d = json.load(fh)
        label, on = solve(d["timestamps"], d["values"])
        with open(dst, "w", encoding="utf-8") as fh:
            json.dump({"label": label, "onset_time": on}, fh)
            fh.write("\n")

if __name__ == "__main__":
    main()
