#!/usr/bin/env bash
# Dungeons and Degenerates — tools/fair_pool.sh (v3.7 "Fair Fights", plan W1; v37:tooling)
# Pools the fair=1 sections of several sim pages: sums every "R<TAB>fair.<key><TAB>value" line of the pages
# (tools/sim.sh "seeds=100&from=...&fair=1" page.txt) and prints the "== fairness" section the way tests/sim/sim.js
# (fairText) prints it for one page: the same lines, the same rounding, then the pooled R fair.* lines. The fixed
# "== fairness" / "-- " legend lines are copied from the first page. One page pooled alone reprints its own section
# byte for byte (the check in docs/notes/autoplay.md "v3.7").
#   tools/fair_pool.sh .tmp/bal-v37/x/p1.txt .tmp/bal-v37/x/p2.txt > .tmp/bal-v37/x/pooled.txt
# No Chrome, awk only. Pool pages of one difficulty and one tgmiss (the "tgmiss" line lists what was pooled).
set -u
if [ $# -lt 1 ]; then echo "usage: tools/fair_pool.sh <page.txt> [page.txt ...]" >&2; exit 2; fi
LC_ALL=C awk -F'\t' '
function floorj(x,   i) { i = int(x); return (x < 0 && i != x) ? i - 1 : i }
function jround(x) { return floorj(x + 0.5) }                      # Math.round
function f1(x) { return sprintf("%.1f", jround(10 * x) / 10) }
function f2(x) { return sprintf("%.2f", jround(100 * x) / 100) }
function fp(a, b) { return b ? f1(100 * a / b) "%" : "-" }
function num(x,   s) {                                               # String(number) for the counts
  if (x == int(x)) return sprintf("%d", x)
  s = sprintf("%.6f", x); sub(/0+$/, "", s); sub(/\.$/, "", s); return s
}
function wilson(k, n,   z, p, d, c, h) {
  z = 1.96; p = k / n; d = 1 + z * z / n
  c = (p + z * z / (2 * n)) / d; h = z * sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
  WLO = c - h; if (WLO < 0) WLO = 0
  WHI = c + h; if (WHI > 1) WHI = 1
}
function fw(k, n) { if (!n) return "- (0/0)"; wilson(k, n); return fp(k, n) " (" num(k) "/" num(n) ", " f1(100 * WLO) "-" f1(100 * WHI) ")" }
function fm(s, s2, n,   mu, t, v, h, lo) {
  if (!n) return "-"
  mu = s / n
  if (n > 1) { t = s2 / n - mu * mu; if (t < 0) t = 0; v = t * n / (n - 1) } else v = 0
  h = 1.96 * sqrt(v / n)
  lo = mu - h; if (lo < 0) lo = 0
  return f1(100 * mu) "% (" f1(100 * lo) "-" f1(100 * (mu + h)) ")"
}
function g(k) { return (k in M) ? M[k] : 0 }
function padE(s, w) { return sprintf("%-" w "s", s) }
function padS(s, w) { return sprintf("%" w "s", s) }
function kidx(k) { return k == "normal" ? 0 : k == "elite" ? 1 : k == "mini" ? 2 : k == "boss" ? 3 : -1 }
function cell(n, pre, never) { return "n " num(n) ": own HP before own first hit " (n ? f1(100 * pre / n) "%" : "-") ", never " fp(never, n) }
function r6(v,   s) { s = sprintf("%.6f", v); return s + 0 }
function rawv(v,   s) { s = sprintf("%.6f", v); sub(/0+$/, "", s); sub(/\.$/, "", s); return s }

{ sub(/\r$/, "") }
# the fixed legend lines of the first page that has a section
FNR == 1 { inSec = 0 }
/^== fairness \(/ { if (!haveLeg) { inSec = 1; nl = 0 } }
inSec && /^== fairness raw/ { LEG["raw"] = $0; inSec = 0; haveLeg = 1; next }
inSec && /^== fairness \(/ { LEG["head"] = $0; next }
inSec && /^-- / { LEG[++nl] = $0; next }
$1 == "R" && index($2, "fair.") == 1 { S[substr($2, 6)] += $3 + 0; next }

END {
  if (!haveLeg) { print "fair_pool: no \"== fairness\" section in the pages (run them with fair=1)" > "/dev/stderr"; exit 1 }
  nk = 0
  for (k in S) { v = r6(S[k]); if (v != 0) { M[k] = v; K[++nk] = k } }
  for (i = 2; i <= nk; i++) { x = K[i]; for (j = i - 1; j >= 1 && K[j] > x; j--) K[j + 1] = K[j]; K[j + 1] = x }

  # tgmiss values pooled, pages
  nt = 0
  for (i = 1; i <= nk; i++) if (K[i] ~ /^tg\.[0-9]+$/) TG[++nt] = substr(K[i], 4) + 0
  for (i = 2; i <= nt; i++) { x = TG[i]; for (j = i - 1; j >= 1 && TG[j] > x; j--) TG[j + 1] = TG[j]; TG[j + 1] = x }
  tgs = ""
  for (i = 1; i <= nt; i++) { c = g("tg." TG[i]); tgs = tgs (i > 1 ? ", " : "") rawv(TG[i] / 100) " (" num(c) (c == 1 ? " page)" : " pages)") }
  print ""
  print LEG["head"]
  print "  pages " num(g("pages")) " · tgmiss " (nt ? tgs : "-")
  print LEG[1]

  # per act x fight kind
  nr = 0
  for (i = 1; i <= nk; i++) if (match(K[i], /^k\.a[0-9]+\.[^.]+\.n$/)) {
    s = substr(K[i], 4); a = s; sub(/\..*/, "", a); kd = s; sub(/^[0-9]+\./, "", kd); sub(/\.n$/, "", kd)
    RA[++nr] = a + 0; RK[nr] = kd
  }
  for (i = 2; i <= nr; i++) {
    xa = RA[i]; xk = RK[i]
    for (j = i - 1; j >= 1 && (RA[j] > xa || (RA[j] == xa && kidx(RK[j]) > kidx(xk))); j--) { RA[j + 1] = RA[j]; RK[j + 1] = RK[j] }
    RA[j + 1] = xa; RK[j + 1] = xk
  }
  split("d1 d2-3 d4-5 d6+ dX env", DIST, " ")
  split("none r1 r2 r3-4 r5+", REACH, " ")
  for (r = 1; r <= nr; r++) {
    p = "k.a" RA[r] "." RK[r] "."; n = g(p "n")
    units = 0; for (i = 1; i <= 5; i++) units = units + g(p "sp." REACH[i])
    ranged = g(p "sp.r3-4") + g(p "sp.r5+")
    tot = 0; for (i = 1; i <= 6; i++) { H[i] = g(p "hit." DIST[i]); tot = tot + H[i] }
    dl = ""; for (i = 1; i <= 6; i++) dl = dl (i > 1 ? " " : "") DIST[i] " " fp(H[i], tot)
    print "  " padE("a" RA[r] " " RK[r], 10) " n " padS(num(n), 4) " · units " num(units) ", ranged " fp(ranged, units) \
      " · HP taken from 2+ tiles " fp(H[2] + H[3] + H[4], tot) ", 4+ " fp(H[3] + H[4], tot) \
      " (" dl "; " f1(tot / n) " HP a fight)" \
      " · before the first hero hit " fm(g(p "pre"), g(p "pre2"), n) " · rounds 1-2 " fm(g(p "r12"), g(p "r122"), n)
    an = g(p "h.r1.n"); ap = g(p "h.r1.pre"); av = g(p "h.r1.never")
    bn = g(p "h.r2.n"); bp = g(p "h.r2.pre"); bv = g(p "h.r2.never")
    cn = g(p "h.r3.n"); cp = g(p "h.r3.pre"); cv = g(p "h.r3.never")
    wl = g(p "wu.land")
    line = padE("", 13) "melee " cell(an + bn, ap + bp, av + bv) " (r1 " cell(an, ap, av) ") · ranged " cell(cn, cp, cv) " · wind-up landings " num(wl)
    if (wl) line = line ": hit a hero " fp(g(p "wu.hit"), wl) " (" num(g(p "wu.hit")) "), landing tiles with a hero " fp(g(p "wu.onHero"), g(p "wu.tiles")) \
      " (" num(g(p "wu.onHero")) "/" num(g(p "wu.tiles")) ")"
    print line
  }

  # bosses
  print LEG[2]
  nb = 0
  for (i = 1; i <= nk; i++) if (K[i] ~ /^b\.[^.]+\.n$/) { id = substr(K[i], 3); sub(/\.n$/, "", id); B[++nb] = id; BA[id] = jround(g("b." id ".actSum") / g("b." id ".n")) }
  for (i = 2; i <= nb; i++) { x = B[i]; for (j = i - 1; j >= 1 && (BA[B[j]] > BA[x] || (BA[B[j]] == BA[x] && B[j] > x)); j--) B[j + 1] = B[j]; B[j + 1] = x }
  split("atonce windup positional dot adds friendly", BC, " ")
  split("at once|wind-up|positional|statuses|adds|friendly", BN, "|")
  for (b = 1; b <= nb; b++) {
    id = B[b]; p = "b." id "."; n = g(p "n"); mx = g(p "max")
    tot = 0; for (i = 1; i <= 6; i++) tot = tot + g(p "cls." BC[i])
    own = g(p "cls.atonce") + g(p "cls.windup") + g(p "cls.positional") + g(p "cls.dot")
    big = ""; bigV = 0
    for (i = 1; i <= nk; i++) if (index(K[i], p "sk.") == 1) {
      v = M[K[i]]; s = substr(K[i], length(p) + 4)
      if (v > bigV || (v == bigV && s < big)) { bigV = v; big = s }
    }
    cl = ""; for (i = 1; i <= 6; i++) cl = cl (i > 1 ? " · " : "") BN[i] " " fp(g(p "cls." BC[i]), mx)
    wl = g(p "wu.land")
    line = "  " padE(id, 20) " a" BA[id] " n " padS(num(n), 3) " · rounds " f1(g(p "rounds") / n) " · party max " f1(mx / n) \
      " · all " fp(tot, mx) ": " cl \
      " · biggest " (big != "" ? big " " fp(bigV, mx) : "-") " · mechanic share " fp(g(p "cls.windup") + g(p "cls.positional"), own) \
      " · wind-ups " f2(g(p "wu.start") / n) " started, " f2(wl / n) " landed a fight"
    if (wl) line = line ": hit a hero " fp(g(p "wu.hit"), wl) " (" num(g(p "wu.hit")) "/" num(wl) "), landing tiles with a hero " fp(g(p "wu.onHero"), g(p "wu.tiles")) \
      " (" num(g(p "wu.onHero")) "/" num(g(p "wu.tiles")) ")"
    print line
  }

  # healer groups
  print LEG[3]
  split("healer|nohealer|ellaria|josiah|josiahOnly|both|valdris|valdrisNone|all", GK, "|")
  split("healer (Ellaria or Josiah)|no healer|Ellaria parties|Josiah parties|Josiah, no Ellaria|both healers|Valdris parties|Valdris, no healer|all runs", GL, "|")
  for (i = 1; i <= 9; i++) {
    p = "grp." GK[i] "."; runs = g(p "runs"); st = g(p "stalled"); a1n = g(p "a1n")
    if (!runs) continue
    print "  " padE(GL[i], 26) " runs " padS(num(runs), 4) " · wins " fw(g(p "wins"), runs - st) (st ? " (+" num(st) " stalled)" : "") \
      " · act-1 loss " (a1n ? fw(a1n - g(p "a1c"), a1n) : "-")
  }
  dh = g("grp.healer.runs") - g("grp.healer.stalled"); rh = dh ? g("grp.healer.wins") / dh : 0
  dn = g("grp.nohealer.runs") - g("grp.nohealer.stalled"); rn = dn ? g("grp.nohealer.wins") / dn : 0
  print "  no healer / healer: " (rh ? f2(rn / rh) "x" : "-")

  # heroes
  print LEG[4]
  nh = 0
  for (i = 1; i <= nk; i++) if (K[i] ~ /^hero\.[^.]+\.runs$/) { id = substr(K[i], 6); sub(/\.runs$/, "", id); HE[++nh] = id; SH[id] = g("hero." id ".wins") / g("hero." id ".runs"); SV[nh] = SH[id] }
  for (i = 2; i <= nh; i++) { x = SV[i]; for (j = i - 1; j >= 1 && SV[j] > x; j--) SV[j + 1] = SV[j]; SV[j + 1] = x }
  med = nh ? (SV[int((nh - 1) / 2) + 1] + SV[int(nh / 2) + 1]) / 2 : 0
  print "  median hero " fp(med, 1)
  for (i = 2; i <= nh; i++) { x = HE[i]; for (j = i - 1; j >= 1 && (SH[HE[j]] < SH[x] || (SH[HE[j]] == SH[x] && HE[j] > x)); j--) HE[j + 1] = HE[j]; HE[j + 1] = x }
  mk = 0; mn = 0; rk = 0; rn2 = 0
  for (i = 1; i <= nh; i++) {
    id = HE[i]; p = "hero." id "."; k = g(p "wins"); n = g(p "runs"); mel = g(p "melee") ? 1 : 0
    print "  " padE(id, 10) " " padE(fw(k, n), 28) " " (med ? f2(k / n / med) "x" : "-") " · " (mel ? "melee" : "ranged")
    if (id != "ellaria" && id != "josiah") { if (mel) { mk += k; mn += n } else { rk += k; rn2 += n } }
  }
  print "  non-healer heroes (all but Ellaria and Josiah): melee " fw(mk, mn) " · ranged " fw(rk, rn2) " · gap " \
    (mn && rn2 ? f1(100 * rk / rn2 - 100 * mk / mn) " points" : "-")

  print LEG["raw"]
  for (i = 1; i <= nk; i++) print "R\tfair." K[i] "\t" rawv(M[K[i]])
}
' "$@"
