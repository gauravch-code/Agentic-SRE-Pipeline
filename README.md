# SRE agent

A Kubernetes memory fixer that has to prove its fix worked. It may restart a Deployment or raise its memory limit,
only inside limits set in code. It measures for a minute afterwards, undoes a raise that did not help, and asks a
person when it is not sure.

[Measured results](https://gauravch-code.github.io/Agentic-SRE-Pipeline/) ·
[How they were measured](docs/RESULTS.md) · [Threat model](docs/THREAT_MODEL.md) · [30-day pilot](docs/PILOT.md)

> **Status:** works in a lab. Nobody outside this project has run it in production yet. If you do, please
> [tell me what it got wrong](../../issues/new?template=pilot.yml).

## Try the read-only check

Lists apps that are killed for memory or close to it. Viewer rights are enough, nothing is installed in your cluster
and nothing is sent anywhere. Needs [uv](https://docs.astral.sh/uv/).

```bash
uvx --from "git+https://github.com/gauravch-code/Agentic-SRE-Pipeline#subdirectory=controller" \
  sre-agent scan -n YOUR_NAMESPACE
```

## What it does

```mermaid
flowchart LR
  D[Detector<br/>Go, read-only] -- signed alert --> P[Policy<br/>allowed options only]
  P --> L[Planner<br/>rules, or a model]
  L -- picks one option --> C{Policy check,<br/>repeated at write time}
  C -- not sure --> H[Person]
  C -- allowed --> W[Write<br/>exact version it checked]
  W --> V{Measure for 60 s}
  V -- healthy --> R[Resolved]
  V -- still crashing --> U[Undo, ask a person]
  A[Admission policy in the<br/>API server] -. blocks anything else .- W
```

| Signal | What it may do |
|---|---|
| Memory stays above 85% of the limit | Restart once. If it comes back within 15 minutes, raise the limit |
| Killed for memory twice in 10 minutes | Raise the limit, at most double, at most to the cap, once a day |
| Crashing for another reason | Nothing. Ask a person |

A model is optional and off by default. If you turn it on, it can only choose between options the policy already
allowed. Anything else it says becomes "ask a person".

## Results

Five rounds of injected faults on a one-node lab cluster. **Not production incidents.**

| Fault | Up, with the agent | Up, plain Kubernetes |
|---|---|---|
| Limit too small | **95.8% (95.0–96.8)** | 0.0% |
| Cache grows, then stays | **96.3% (96.0–97.0)** | 10.9% (10.5–11.2) |
| Slow leak | 99.7% (99.7–100.0) | 99.5% (99.3–99.8) |
| Cannot be fixed | 0.0% | 0.0% |
| Broken settings | 0.0% | 0.0% |
| Busy but healthy | 99.7% (99.5–99.8) | 99.5% (99.5–99.7) |

It helped with the two faults that more memory cures and made no useful difference to the rest. It changed nothing in
the healthy app or the one with broken settings, and it undid its one attempt on the app nothing could fix.
[Full numbers, including what went wrong while measuring](docs/RESULTS.md).

## Install

Needs Kubernetes 1.30+ and metrics-server. It starts in `observe` mode: its service account is not allowed to change
anything.

```bash
helm install sre-agent oci://ghcr.io/gauravch-code/charts/sre-agent --version 2.0.0 \
  -n sre-agent --create-namespace --set namespaces={my-app}
kubectl -n my-app annotate deployment/my-api sre-agent.io/enabled=true
kubectl -n sre-agent exec deploy/sre-agent-controller -- sre-agent incidents
```

| Mode | What happens |
|---|---|
| `observe` | Records what it would have done |
| `approve` | Asks, then acts on `sre-agent approve ID` |
| `auto` | Acts inside the policy; memory raises still ask unless `autoMemory=true` |

Stop it at any time: `kubectl -n sre-agent patch configmap sre-agent-control -p '{"data":{"paused":"true"}}'`

**Assistants:** `sre-agent-mcp` is a Model Context Protocol server (install with the `mcp` extra; set `SRE_URL` and
`SRE_ADMIN_TOKEN`). It can list incidents and pause. It cannot approve, resume or act.

## Limits

* Deployments and memory only. Not StatefulSets, CPU or disks.
* GitOps tools will revert a memory change.
* It does not check free memory on the nodes.
* The optional OpenAI planner is tested against a fake server, not the live service.
* One controller. While it is down, nothing is fixed and nothing is made worse.

## Why version 2

Version 1 was an "autonomous SRE" demo. Tested like an attacker, it obeyed `do NOT patch memory to 900Gi` by patching
to 900Gi, restarted the wrong Deployment, reported success without checking, and decided what had happened by looking
for the word "patch" in its own summary. Each of those is now a test.

## Develop

```bash
pip install -e "controller[dev,mcp]" && pytest controller && ruff check controller
(cd detector && go test ./...)
bash lab/up.sh               # k3s in Docker; never touches your kubeconfig
python lab/live_tests.py     # installs it, then: off switch, crash mid-action, approvals
bash lab/attack.sh           # 28 break-out attempts, all must be rejected
```

Built with Claude Code, which wrote most of this version.
