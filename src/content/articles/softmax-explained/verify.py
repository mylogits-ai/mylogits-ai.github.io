# MIT License
# Copyright (c) 2026 MyLogits
#
# Permission is hereby granted, free of charge, to any person obtaining a copy
# of this software and associated documentation files (the "Software"), to deal
# in the Software without restriction, including without limitation the rights
# to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
# copies of the Software, and to permit persons to whom the Software is
# furnished to do so, subject to the following conditions:
#
# The above copyright notice and this permission notice shall be included in all
# copies or substantial portions of the Software.
#
# THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
# IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
# FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
# AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
# LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
# OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
# SOFTWARE.

"""Softmax experiments. Run with python -I verify.py NEW_DIRECTORY. MIT."""

import json, math, platform, sys
from decimal import Decimal as D, getcontext
from pathlib import Path
import numpy as np
import torch as th
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from importlib.metadata import version

assert __debug__ and sys.version_info[:3] == (3, 12, 3)
for line in Path(__file__).with_name("requirements.txt").read_text().splitlines():
    name, v = line.split("==")
    assert version(name) == v
out = Path(sys.argv[1])
out.mkdir(mode=0o700)
getcontext().prec = 70
th.set_num_threads(1)
th.use_deterministic_algorithms(True)
th.manual_seed(1729)
rng = np.random.default_rng(1729)
R = dict(
    python=platform.python_version(),
    system=platform.system(),
    machine=platform.machine(),
    numpy=np.__version__,
    torch=th.__version__,
    matplotlib=matplotlib.__version__,
    seed=1729,
)


def oracle(z, t=D(1)):
    """High-precision reference for the integer test inputs."""
    w = [(D(i) / t).exp() for i in z]
    return [a / sum(w) for a in w]


def soft(z, t=1):
    w = np.exp((z - z.max(axis=-1, keepdims=True)) / t)
    return w / w.sum(axis=-1, keepdims=True)


def err(a, b):
    return float(np.max(abs(np.asarray(a, dtype=float) - np.asarray(b, dtype=float))))


# Exact checks use integer ticket counts raised to inverse temperature.
cases = [
    ([4, 2, 1], 1),
    ([4, 2, 1], 0.5),
    ([4, 2, 3], 1),
    ([4, 2, 3], 0.5),
    ([4, 2, 4], 1),
]
z = np.array([np.log(a) / t for a, t in cases])
truth = np.array(
    [np.array(a) ** int(1 / t) / sum(i ** int(1 / t) for i in a) for a, t in cases]
)
R["exact"] = []
R["stress"] = []
R["sampling"] = []
R["gradient"] = []
s = np.array([3.0, 2.0, 0.0])


def obs(t):
    """A, B, C and entropy in nats for the reversal example."""
    p = soft(s, t)
    return np.r_[p, -p @ np.log(p)]


def analytic(t):
    """Temperature derivatives in the same order as obs."""
    p = soft(s, t)
    mu = p @ s
    return np.r_[p * (mu - s) / t**2, p @ ((s - mu) ** 2) / t**3]


# Locate the crossing from the mean alone before comparing with the proof.
lo, hi = D(1), D(10)
for i in range(202):
    mid = (lo + hi) / 2
    p = oracle([3, 2, 0], mid)
    if 3 * p[0] + 2 * p[1] > 2:
        lo = mid
    else:
        hi = mid
star = D(3) / D(2).ln()
assert lo < star < hi and hi - lo < D("1e-58")
R["peak"] = dict(
    t=str(star), bracket=[str(lo), str(hi)], values=obs(float(star)).tolist()
)
grid = np.geomspace(0.1, 10, 121)
rows = np.array([[t, *obs(t), *analytic(t)] for t in grid])
np.savetxt(
    out / "trajectory.csv",
    rows,
    delimiter=",",
    header="T,A,B,C,H_nats,A_prime,B_prime,C_prime,H_prime",
    comments="",
)
assert np.all(np.sign(rows[:, 6]) == np.sign(float(star) - grid)) and np.all(
    rows[:, 8] > 0
)
assert np.allclose(soft(np.array([2.0, 2.0, 0.0]), 1e-4), [0.5, 0.5, 0])
assert np.allclose(soft(np.ones(3)), np.ones(3) / 3)
assert err(th.tensor(z).softmax(0).numpy().sum(1), 1) > 0.1
# Stress checks vary dtype, input offset and dynamic range.
for dt, tol, gtol in [
    (np.float16, 0.002, 0.01),
    (np.float32, 2e-6, 2e-5),
    (np.float64, 1e-12, 1e-12),
]:
    typ = dt.__name__
    td = getattr(th, typ)
    for offset in (0, -100, 100):
        a = (z + offset).astype(dt)
        n = soft(a)
        q = th.tensor(a).softmax(-1).numpy()
        errors = [err(x, truth) for x in (n, q)]
        R["exact"].append([typ, offset, *errors])
        if not offset or dt == np.float64:
            assert (
                max(errors) <= tol
                and err(n.sum(1), 1) <= tol
                and err(q.sum(1), 1) <= tol
            )
            assert err(soft(a[:, ::-1]), truth[:, ::-1]) <= tol

    # Native-precision objective, evaluate only where log(p) stays finite.
    def objective(t):
        p = (th.tensor(s, dtype=td) / t).softmax(0)
        return th.cat([p, -(p * p.log()).sum().view(1)])

    auto = []
    fd = []
    for t in grid if dt == np.float64 else [0.5, 1.0, 2.0]:
        jac = th.autograd.functional.jacobian(objective, th.tensor(t, dtype=td)).numpy()
        auto.append(err(jac, analytic(t)))
    for t in (0.5, 1.0, 2.0):
        h = t * 1e-5
        fd.append(err((obs(t + h) - obs(t - h)) / (2 * h), analytic(t)))
    assert max(auto) <= gtol and max(fd) < 1e-7
    R["gradient"].append(
        dict(dtype=typ, points=len(auto), autograd=max(auto), centered64=fd)
    )
    for vec in (
        [1000, 999, 998],
        [-1000, -1001, -1002],
        [0, -20, -120],
        [10000, 9999, 9998],
    ):
        x = np.array(vec, dtype=dt)
        ref = oracle(vec)
        with np.errstate(all="ignore"):
            w = np.exp(x)
            naive = w / w.sum()
            n = soft(x)
            q = th.tensor(x).softmax(0).numpy()
        assert np.isfinite(n).all() and np.isfinite(q).all()
        R["stress"].append(
            dict(
                dtype=typ,
                input=vec,
                stored=x.tolist(),
                naive_nonfinite=int((~np.isfinite(naive)).sum()),
                stable_numpy=n.tolist(),
                stable_torch=q.tolist(),
                zero_counts=[int((a == 0).sum()) for a in (n, q)],
                errors=[err(a, ref) for a in (n, q)],
            )
        )
# Draw independently from each seeded stream, advancing it between conditions.
for t, p in zip((1, 0.5), truth[:2]):
    N = 100000
    for backend, x in [
        ("numpy", rng.choice(3, N, p=p)),
        ("torch", th.multinomial(th.tensor(p), N, True).numpy()),
    ]:
        counts = np.bincount(x, minlength=3)
        residual = (counts / N - p) / np.sqrt(p * (1 - p) / N)
        assert abs(residual).max() < 5
        R["sampling"].append([backend, t, counts.tolist(), residual.tolist()])
(out / "results.json").write_text(json.dumps(R, indent=2, allow_nan=False) + "\n")
colors = ["#2557D6", "#994B00", "#16191D"]
fig, axes = plt.subplots(2, 1, figsize=(6, 5), sharex=True, layout="constrained")
for i in range(3):
    axes[0].plot(
        grid,
        rows[:, i + 1],
        ["-", "--", ":"][i],
        color=colors[i],
        lw=2.5,
        label="ABC"[i],
    )
axes[0].legend(ncol=3)
axes[0].set(ylabel="Probability", ylim=(-0.02, 1.04))
axes[0].plot(float(star), obs(float(star))[1], "o", color=colors[1])
axes[0].annotate(
    "B peaks at 4.328",
    xy=(float(star), 0.346),
    xytext=(1.25, 0.84),
    arrowprops={"arrowstyle": "->"},
)
axes[1].plot(grid, rows[:, 4], color=colors[0], lw=2)
axes[1].axhline(math.log(3), ls=":", color="black", label="ln 3")
axes[1].legend()
axes[1].set(xlabel="Temperature (log scale)", ylabel="Entropy (nats)")
for ax in axes:
    ax.set_xscale("log")
    ax.axvline(float(star), color="#777777", ls="--", lw=1)
    ax.grid(alpha=0.15)
fig.savefig(out / "temperature.png", dpi=165)
fig, ax = plt.subplots(figsize=(5, 4), layout="constrained")
V = np.array([[0.0, 0.0], [1.0, 0.0], [0.5, np.sqrt(3) / 2]])
ax.plot(*V[[0, 1, 2, 0]].T, color="black")
for label, point in zip("ABC", V):
    ax.text(*point, label, ha="center", va="bottom" if label == "C" else "top", size=14)
ax.plot(*np.array([[1 / 3, 0], V[2]]).T, "--", color=colors[0], label="A : B = 2 : 1")
for j, idx in enumerate([0, 2]):
    xy = truth[idx] @ V
    ax.plot(*xy, ["o", "s"][j], color=colors[j])
    ax.annotate(
        ["(4,2,1) / 7", "(4,2,3) / 9"][j],
        xy,
        xytext=(0.56, 0.1 + 0.24 * j),
        arrowprops={"arrowstyle": "->"},
    )
ax.set_aspect("equal")
ax.axis("off")
ax.set_title("Fixed pairwise odds", pad=12)
ax.legend(loc="upper left", frameon=False)
fig.savefig(out / "simplex.png", dpi=165)
