import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BellRing,
  Bot,
  Boxes,
  Braces,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleHelp,
  Clock3,
  CloudCog,
  Code2,
  Cpu,
  Database,
  ExternalLink,
  FileCode2,
  Gauge,
  Github,
  HardDrive,
  History,
  Layers3,
  LockKeyhole,
  MemoryStick,
  Network,
  Play,
  Radio,
  RefreshCcw,
  RotateCcw,
  Route,
  Server,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TerminalSquare,
  TimerReset,
  Workflow,
  Wrench,
  X,
  Zap,
} from 'lucide-react';

type View = 'command' | 'topology' | 'policies';
type Stage = 0 | 1 | 2 | 3 | 4 | 5 | 6;

const stageCopy: Record<Stage, { label: string; status: string; memory: number; limit: string; color: string }> = {
  0: { label: 'Monitoring', status: 'Nominal', memory: 46, limit: '10 Mi', color: 'blue' },
  1: { label: 'Threshold breached', status: 'OOM risk', memory: 92, limit: '10 Mi', color: 'red' },
  2: { label: 'AI investigating', status: 'Active incident', memory: 93, limit: '10 Mi', color: 'amber' },
  3: { label: 'Restart completed', status: 'Watching recovery', memory: 42, limit: '10 Mi', color: 'blue' },
  4: { label: 'Alert returned', status: 'Escalated', memory: 94, limit: '10 Mi', color: 'red' },
  5: { label: 'Memory patching', status: 'Remediating', memory: 68, limit: '20 Mi', color: 'amber' },
  6: { label: 'Recovery verified', status: 'Stable', memory: 44, limit: '20 Mi', color: 'cyan' },
};

const streams: Record<Stage, string[]> = {
  0: ['14:02:00  agent  Prometheus query completed · 46.2%', '14:02:05  agent  7 pods healthy in namespace default', '14:02:10  agent  Memory below 80% threshold'],
  1: ['14:02:15  prom   sre-agent-deployment · 92.4% of limit', '14:02:15  agent  OOM_RISK threshold breached', '14:02:15  http   POST /alert · 202 accepted'],
  2: ['14:02:16  crew   Autonomous Kubernetes SRE started', '14:02:17  mcp    get limits → memory: 10Mi', '14:02:18  mcp    get logs for pod sre-agent-deployment-7c84f-x9k2p', '14:02:19  logs   allocation burst detected · heap growing'],
  3: ['14:02:20  mcp    restart deployment', '14:02:20  k8s    rollout annotation patched', '14:02:27  agent  replacement pod ready · memory 42.1%', '14:02:27  memory restart_history[sre-agent-deployment] saved'],
  4: ['14:03:31  prom   replacement pod · 94.1% of limit', '14:03:31  agent  OOM_RISK threshold breached again', '14:03:31  crew   prior restart found · 71 seconds ago', '14:03:31  policy restart proven ineffective → patch required'],
  5: ['14:03:32  mcp    get limits → memory: 10Mi', '14:03:33  mcp    patch memory to 20Mi', '14:03:33  k8s    limits 20Mi · requests 10Mi', '14:03:34  k8s    rollout revision 4 progressing'],
  6: ['14:03:42  k8s    rollout revision 4 available', '14:03:47  prom   memory 44.3% of new 20Mi limit', '14:03:52  agent  no alert emitted · threshold clear', '14:03:52  crew   restart history cleared · incident resolved'],
};

const timeline = [
  { at: 1, icon: BellRing, title: 'Memory threshold breached', detail: '92.4% of 10 Mi · OOM_RISK' },
  { at: 2, icon: Bot, title: 'AI investigation started', detail: 'Alert accepted after cooldown check' },
  { at: 2, icon: Braces, title: 'MCP evidence collected', detail: 'Limits and last 20 log lines' },
  { at: 3, icon: RotateCcw, title: 'Rolling restart executed', detail: 'Cheapest remediation attempted first' },
  { at: 4, icon: History, title: 'Recurrence recognized', detail: 'Restart failed inside 120 s window' },
  { at: 5, icon: MemoryStick, title: 'Memory patched to 20 Mi', detail: 'Limit doubled · request set to 10 Mi' },
  { at: 6, icon: ShieldCheck, title: 'Recovery verified', detail: '44.3% usage · alert stream silent' },
];

function BrandMark() {
  return <span className="brand-mark"><i /><i /><i /><i /></span>;
}

function App() {
  const [view, setView] = useState<View>('command');
  const [stage, setStage] = useState<Stage>(0);
  const [busy, setBusy] = useState(false);
  const [guide, setGuide] = useState(true);
  const [tourStep, setTourStep] = useState<number | null>(null);
  const [threshold, setThreshold] = useState(80);
  const [cooldown, setCooldown] = useState(30);
  const [escalationWindow, setEscalationWindow] = useState(120);
  const [autoRemediate, setAutoRemediate] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const run = (steps: Stage[]) => {
    if (busy) return;
    setBusy(true);
    steps.forEach((next, index) => window.setTimeout(() => {
      setStage(next);
      if (index === steps.length - 1) setBusy(false);
    }, 650 + index * 850));
  };

  const reset = () => { setStage(0); setBusy(false); notify('Simulation reset to nominal cluster state.'); };
  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(null), 2400); };
  const startFirstAlert = () => run([1, 2, 3]);
  const triggerRecurrence = () => run([4, 5, 6]);

  const tour = [
    { view: 'command' as View, label: 'Detect', title: 'Trip the memory threshold', copy: 'Run the first alert. The Go agent evaluates Prometheus data every five seconds and fires only above the configured limit.' },
    { view: 'command' as View, label: 'Remediate', title: 'Watch evidence drive action', copy: 'The AI reads limits and logs through an allowlisted MCP tool, then attempts a rolling restart before escalating.' },
    { view: 'topology' as View, label: 'Understand', title: 'Follow the request path', copy: 'See how cluster telemetry, the external orchestrator, and the in-cluster MCP server divide responsibility.' },
    { view: 'policies' as View, label: 'Control', title: 'Automation has boundaries', copy: 'Thresholds, cooldowns, escalation memory, tool allowlists, and a 2x patch ceiling constrain autonomous action.' },
  ];

  const startTour = () => { setGuide(false); setStage(0); setView('command'); setTourStep(0); };
  const advanceTour = () => {
    if (tourStep === null) return;
    if (tourStep === tour.length - 1) { setTourStep(null); setView('command'); notify('Tour complete. Run the two-alert incident sequence.'); return; }
    const next = tourStep + 1; setTourStep(next); setView(tour[next].view);
  };

  return <div className="shell">
    <Sidebar view={view} setView={setView} stage={stage} />
    <main className="workspace">
      <Topbar stage={stage} reset={reset} openGuide={() => setGuide(true)} />
      {view === 'command' && <CommandCenter stage={stage} busy={busy} start={startFirstAlert} recur={triggerRecurrence} reset={reset} />}
      {view === 'topology' && <Topology stage={stage} />}
      {view === 'policies' && <Policies threshold={threshold} setThreshold={setThreshold} cooldown={cooldown} setCooldown={setCooldown} escalationWindow={escalationWindow} setEscalationWindow={setEscalationWindow} auto={autoRemediate} setAuto={setAutoRemediate} notify={notify} />}
    </main>
    {guide && <Welcome close={() => setGuide(false)} start={startTour} />}
    {tourStep !== null && <TourCoach step={tourStep} tour={tour} next={advanceTour} close={() => setTourStep(null)} />}
    {toast && <div className="toast"><CheckCircle2 size={16} />{toast}</div>}
  </div>;
}

function Sidebar({ view, setView, stage }: { view: View; setView: (view: View) => void; stage: Stage }) {
  const nav = [
    { id: 'command' as View, label: 'Command center', icon: Gauge },
    { id: 'topology' as View, label: 'System topology', icon: Network },
    { id: 'policies' as View, label: 'Policies', icon: SlidersHorizontal },
  ];
  return <aside className="sidebar">
    <div className="brand"><BrandMark /><div><strong>Agentic SRE</strong><span>Autonomous remediation</span></div></div>
    <p className="nav-label">OPERATIONS</p>
    <nav>{nav.map(({ id, label, icon: Icon }) => <button key={id} className={view === id ? 'active' : ''} onClick={() => setView(id)}><Icon size={17} /><span>{label}</span>{id === 'command' && stage > 0 && stage < 6 ? <i /> : null}</button>)}</nav>
    <div className="side-rule" />
    <p className="nav-label">CLUSTER</p>
    <div className="cluster-tree"><div><Boxes /><span>docker-desktop</span><small>connected</small></div><div><Layers3 /><span>default</span><small>namespace</small></div><div><Server /><span>sre-agent</span><small className={stage === 1 || stage === 2 || stage === 4 ? 'danger' : ''}>{stage === 1 || stage === 2 || stage === 4 ? 'pressure' : 'running'}</small></div><div><CloudCog /><span>kube-mcp</span><small>ready</small></div><div><Database /><span>prometheus</span><small>healthy</small></div></div>
    <div className="autonomy-card"><Bot size={17} /><div><strong>Autonomy enabled</strong><span>4 tools allowlisted</span></div><i /></div>
    <a href="https://github.com/gauravch-code/Agentic-SRE-Pipeline" target="_blank" rel="noreferrer" className="repo"><Github size={15} /><span>View source</span><ExternalLink size={13} /></a>
  </aside>;
}

function Topbar({ stage, reset, openGuide }: { stage: Stage; reset: () => void; openGuide: () => void }) {
  return <header className="topbar"><div className="crumb"><span>docker-desktop</span><ChevronRight size={13} /><strong>default</strong></div><div className="top-actions"><span className="demo-badge"><LockKeyhole size={13} />Keyless simulation</span><button onClick={openGuide}><CircleHelp size={15} /><span>How it works</span></button><button onClick={reset} title="Reset simulation" aria-label="Reset simulation"><RefreshCcw size={15} /></button><span className={`cluster-state ${stageCopy[stage].color}`}><i />{stageCopy[stage].status}</span></div></header>;
}

function CommandCenter({ stage, busy, start, recur, reset }: { stage: Stage; busy: boolean; start: () => void; recur: () => void; reset: () => void }) {
  const state = stageCopy[stage];
  return <div className="page command-page">
    <div className="page-head"><div><p>INCIDENT COMMAND</p><h1>Autonomous remediation, in motion.</h1><span>Watch the complete Kubernetes memory incident from threshold breach to verified recovery.</span></div><div className="page-actions">{stage === 0 && <button className="primary" onClick={start}><Play size={15} />Run first alert</button>}{stage === 3 && <button className="warning" onClick={recur}><AlertTriangle size={15} />Trigger recurrence</button>}{stage === 6 && <button className="secondary" onClick={reset}><RotateCcw size={15} />Run again</button>}{busy && <span className="working"><RefreshCcw size={14} />Agent working</span>}</div></div>
    <div className="metric-row"><Metric icon={MemoryStick} label="Pod memory" value={`${state.memory}%`} note={`of ${state.limit} limit`} tone={state.memory > 80 ? 'red' : 'blue'} /><Metric icon={Clock3} label="Mean detection" value="5.0s" note="Prometheus interval" tone="blue" /><Metric icon={TimerReset} label="Alert cooldown" value="30s" note="per deployment" tone="amber" /><Metric icon={Wrench} label="Actions today" value={stage < 3 ? '0' : stage < 5 ? '1' : '2'} note={stage < 5 ? 'restart' : 'restart + patch'} tone="violet" /></div>
    <div className="command-grid">
      <section className="panel chart-panel"><PanelHead eyebrow="LIVE TELEMETRY" title="sre-agent-deployment memory" action={<span className={`live-chip ${state.color}`}><i />{state.label}</span>} /><MemoryChart stage={stage} /><div className="chart-foot"><span><i className="usage-dot" />Usage</span><span><i className="threshold-dot" />80% threshold</span><strong>{state.memory}% <small>/ {state.limit}</small></strong></div></section>
      <section className="panel incident-panel"><PanelHead eyebrow="INCIDENT INC-0241" title="Autonomous action trail" action={<span className={`severity ${stage === 0 || stage === 6 ? 'clear' : ''}`}>{stage === 0 ? 'No incident' : stage === 6 ? 'Resolved' : 'SEV-2'}</span>} /><div className="timeline">{timeline.map((item, index) => <TimelineItem key={item.title} item={item} index={index} stage={stage} />)}</div></section>
      <section className="panel terminal-panel"><PanelHead eyebrow="EVENT STREAM" title="Agent and cluster logs" action={<TerminalSquare size={17} />} /><div className="terminal-bar"><span /><span /><span /><small>live · default/sre-agent-deployment</small></div><pre>{streams[stage].map((line, index) => <code key={index} className={line.includes('OOM') || line.includes('breached') ? 'error' : line.includes('mcp') || line.includes('crew') ? 'agent' : ''}>{line}</code>)}</pre></section>
      <section className="panel workload-panel"><PanelHead eyebrow="WORKLOADS" title="Namespace default" action={<button className="icon-button" aria-label="Workload settings"><Settings2 size={15} /></button>} /><div className="workload-table"><div className="table-head"><span>Workload</span><span>Ready</span><span>Memory</span><span>Status</span></div><Workload icon={Cpu} name="sre-agent-deployment" ready="1/1" memory={`${state.memory}%`} status={state.status} tone={state.color} /><Workload icon={CloudCog} name="kube-mcp-server" ready="1/1" memory="18%" status="Ready" tone="blue" /><Workload icon={Database} name="prometheus-server" ready="1/1" memory="36%" status="Ready" tone="blue" /></div></section>
    </div>
  </div>;
}

function Metric({ icon: Icon, label, value, note, tone }: { icon: typeof Activity; label: string; value: string; note: string; tone: string }) {
  return <div className={`metric ${tone}`}><Icon size={18} /><span>{label}</span><strong>{value}</strong><small>{note}</small></div>;
}

function PanelHead({ eyebrow, title, action }: { eyebrow: string; title: string; action: React.ReactNode }) {
  return <header className="panel-head"><div><p>{eyebrow}</p><h2>{title}</h2></div>{action}</header>;
}

function MemoryChart({ stage }: { stage: Stage }) {
  const values: Record<Stage, number[]> = {
    0: [39, 42, 45, 43, 47, 44, 46], 1: [43, 48, 57, 68, 76, 86, 92], 2: [48, 57, 68, 78, 88, 92, 93],
    3: [68, 79, 91, 66, 51, 45, 42], 4: [42, 47, 56, 68, 79, 89, 94], 5: [76, 88, 94, 83, 77, 71, 68], 6: [83, 71, 61, 54, 49, 46, 44],
  };
  const points = values[stage].map((value, index) => `${index * 100},${165 - value * 1.45}`).join(' ');
  return <div className="chart"><div className="chart-y"><span>100%</span><span>80%</span><span>60%</span><span>40%</span><span>20%</span></div><svg viewBox="0 0 600 170" preserveAspectRatio="none" role="img" aria-label={`Memory usage is ${stageCopy[stage].memory} percent`}><line x1="0" y1="49" x2="600" y2="49" className="threshold" /><polyline points={points} className={stageCopy[stage].memory > 80 ? 'danger-line' : 'usage-line'} /><circle cx="600" cy={165 - values[stage][6] * 1.45} r="5" className={stageCopy[stage].memory > 80 ? 'danger-point' : 'usage-point'} /></svg><div className="chart-x"><span>-30s</span><span>-25s</span><span>-20s</span><span>-15s</span><span>-10s</span><span>-5s</span><span>now</span></div></div>;
}

function TimelineItem({ item, index, stage }: { item: typeof timeline[number]; index: number; stage: Stage }) {
  const Icon = item.icon; const done = stage > item.at || stage === 6; const active = stage === item.at && stage !== 6;
  return <div className={`timeline-item ${done ? 'done' : active ? 'active' : 'pending'}`}><span>{done ? <Check size={13} /> : <Icon size={13} />}</span><div><strong>{item.title}</strong><small>{item.detail}</small></div><time>{done || active ? `14:${String(2 + Math.floor(index / 4)).padStart(2, '0')}:${String(15 + index * 4).slice(-2)}` : '—'}</time></div>;
}

function Workload({ icon: Icon, name, ready, memory, status, tone }: { icon: typeof Cpu; name: string; ready: string; memory: string; status: string; tone: string }) {
  return <div className="workload"><span><Icon size={14} />{name}</span><span>{ready}</span><span>{memory}</span><span className={`status ${tone}`}><i />{status}</span></div>;
}

function Topology({ stage }: { stage: Stage }) {
  const active = stage > 0;
  return <div className="page topology-page"><div className="page-head"><div><p>SYSTEM TOPOLOGY</p><h1>Every boundary has one job.</h1><span>Telemetry stays in-cluster. Reasoning runs outside. MCP translates four allowlisted intents into Kubernetes API calls.</span></div><span className={`path-state ${active ? 'active' : ''}`}><Radio size={14} />{active ? 'Incident path active' : 'Awaiting alert'}</span></div>
    <section className="topology-canvas">
      <div className="zone cluster-zone"><div className="zone-label"><Boxes size={14} />KUBERNETES CLUSTER</div><TopologyNode icon={Database} eyebrow="METRICS" title="Prometheus" copy="Usage and limits every 5 seconds" status="query" active={active} /><FlowArrow active={active} label="PromQL" /><TopologyNode icon={Activity} eyebrow="GO SERVICE" title="Cluster agent" copy="Threshold and 30s cooldown" status="POST /alert" active={stage >= 1} /></div>
      <FlowArrow active={stage >= 1} label="HTTP alert" large />
      <div className="zone orchestrator-zone"><div className="zone-label"><Bot size={14} />EXTERNAL CONTROL PLANE</div><TopologyNode icon={Bot} eyebrow="CREWAI" title="AI orchestrator" copy="Context, memory, decision rules" status="gpt-4o-mini" active={stage >= 2} /></div>
      <FlowArrow active={stage >= 2} label="NL command" large />
      <div className="zone cluster-zone"><div className="zone-label"><ShieldCheck size={14} />KUBERNETES CLUSTER</div><TopologyNode icon={Braces} eyebrow="FLASK SERVICE" title="Kube MCP" copy="Intent parser and API adapter" status="4 tools" active={stage >= 2} /><FlowArrow active={stage >= 2} label="K8s API" /><TopologyNode icon={Server} eyebrow="WORKLOAD" title="sre-agent" copy={`${stageCopy[stage].memory}% of ${stageCopy[stage].limit}`} status={stageCopy[stage].status} active={stage >= 1} /></div>
    </section>
    <div className="contract-grid"><div><FileCode2 /><strong>Observe</strong><span>Prometheus and client-go expose only the evidence required for diagnosis.</span></div><div><Route /><strong>Decide</strong><span>CrewAI follows explicit restart-first and recurrence-escalation rules.</span></div><div><ShieldCheck /><strong>Act</strong><span>MCP accepts limits, logs, restart, and bounded memory patch intents.</span></div></div>
  </div>;
}

function TopologyNode({ icon: Icon, eyebrow, title, copy, status, active }: { icon: typeof Bot; eyebrow: string; title: string; copy: string; status: string; active: boolean }) {
  return <div className={`topology-node ${active ? 'active' : ''}`}><span className="node-icon"><Icon size={21} /></span><div><small>{eyebrow}</small><strong>{title}</strong><p>{copy}</p></div><em>{status}</em></div>;
}

function FlowArrow({ active, label, large = false }: { active: boolean; label: string; large?: boolean }) {
  return <div className={`flow-arrow ${active ? 'active' : ''} ${large ? 'large' : ''}`}><span>{label}</span><i /><ArrowRight size={15} /></div>;
}

function Policies({ threshold, setThreshold, cooldown, setCooldown, escalationWindow, setEscalationWindow, auto, setAuto, notify }: { threshold: number; setThreshold: (value: number) => void; cooldown: number; setCooldown: (value: number) => void; escalationWindow: number; setEscalationWindow: (value: number) => void; auto: boolean; setAuto: (value: boolean) => void; notify: (message: string) => void }) {
  return <div className="page policies-page"><div className="page-head"><div><p>AUTONOMY POLICIES</p><h1>Fast action, explicit boundaries.</h1><span>Every autonomous decision is constrained by thresholds, time windows, tool scope, and patch ceilings.</span></div><button className="secondary" onClick={() => notify('Policy configuration saved for this demo session.')}><Check size={15} />Save policy</button></div>
    <div className="policy-grid">
      <section className="panel policy-controls"><PanelHead eyebrow="TRIPWIRES" title="Detection and deduplication" action={<BellRing size={18} />} /><PolicySlider label="Memory threshold" value={threshold} unit="%" min={60} max={95} onChange={setThreshold} note="Alert only when working-set usage exceeds this share of the configured limit." /><PolicySlider label="Alert cooldown" value={cooldown} unit="s" min={10} max={90} onChange={setCooldown} note="Suppress duplicate alerts for the same pod while an investigation is active." /><PolicySlider label="Escalation window" value={escalationWindow} unit="s" min={60} max={300} onChange={setEscalationWindow} note="A repeat alert inside this window proves that the restart was ineffective." /></section>
      <section className="panel autonomy-panel"><PanelHead eyebrow="EXECUTION" title="Autonomous action mode" action={<Bot size={18} />} /><div className="toggle-row"><div><strong>Automatic remediation</strong><span>Permit allowlisted actions without human approval.</span></div><button className={`toggle ${auto ? 'on' : ''}`} aria-label="Toggle automatic remediation" onClick={() => setAuto(!auto)}><i /></button></div><div className="boundary"><ShieldCheck size={19} /><div><strong>Maximum patch: 2x current limit</strong><span>The AI may double memory once. Larger changes require a human operator.</span></div></div><div className="boundary"><History size={19} /><div><strong>Restart memory: 120 seconds</strong><span>Repeated alerts force escalation instead of looping the same action.</span></div></div><div className="boundary"><RotateCcw size={19} /><div><strong>Revision history: 3</strong><span>Kubernetes retains three revisions for operator rollback.</span></div></div></section>
      <section className="panel tools-panel"><PanelHead eyebrow="MCP ALLOWLIST" title="Four exact cluster intents" action={<LockKeyhole size={18} />} /><div className="tool-list"><Tool name="get limits" scope="read" icon={Gauge} /><Tool name="get logs for pod <name>" scope="read" icon={FileCode2} /><Tool name="restart deployment" scope="write" icon={RotateCcw} /><Tool name="patch memory to <value>Mi" scope="write · capped" icon={MemoryStick} /></div><div className="deny-note"><X size={14} /><span>Shell access, arbitrary manifests, deletes, secrets, and namespace changes are not exposed.</span></div></section>
      <section className="panel decision-rules"><PanelHead eyebrow="DECISION ORDER" title="Deterministic escalation contract" action={<Workflow size={18} />} /><div className="rule"><span>01</span><div><strong>Collect evidence first</strong><p>Read current limits, then retrieve the pod’s last 20 log lines.</p></div></div><div className="rule"><span>02</span><div><strong>Restart on first alert</strong><p>Choose the lowest-cost reversible action when no remediation history exists.</p></div></div><div className="rule"><span>03</span><div><strong>Patch on recurrence</strong><p>If the alert returns within 120 seconds, prohibit another restart and double memory.</p></div></div></section>
    </div>
  </div>;
}

function PolicySlider({ label, value, unit, min, max, onChange, note }: { label: string; value: number; unit: string; min: number; max: number; onChange: (value: number) => void; note: string }) {
  return <label className="policy-slider"><div><strong>{label}</strong><span>{value}{unit}</span></div><input type="range" min={min} max={max} value={value} onChange={(event) => onChange(Number(event.target.value))} /><small>{note}</small></label>;
}

function Tool({ name, scope, icon: Icon }: { name: string; scope: string; icon: typeof Gauge }) {
  return <div><span><Icon size={15} /></span><code>{name}</code><small>{scope}</small></div>;
}

function Welcome({ close, start }: { close: () => void; start: () => void }) {
  return <div className="welcome-layer" role="dialog" aria-modal="true" aria-labelledby="welcome-title"><div className="welcome-backdrop" /><section className="welcome"><img src={`${import.meta.env.BASE_URL}incident-command.png`} alt="A data center incident path leading from an alert to diagnostics and remediation" /><div className="welcome-shade" /><div className="welcome-brand"><BrandMark /><strong>Agentic SRE</strong><span>INCIDENT SIMULATOR</span></div><div className="welcome-copy"><span className="welcome-kicker"><Zap size={13} />Autonomous Kubernetes recovery</span><h1 id="welcome-title">When the alert fires, the AI is already moving.</h1><p>Run a complete memory incident: detect the breach, collect evidence, restart once, recognize recurrence, patch the limit, and verify silence.</p><div className="welcome-flow"><span>DETECT</span><i /><span>INVESTIGATE</span><i /><span>REMEDIATE</span><i /><span>VERIFY</span></div><div className="welcome-actions"><button onClick={start}>Start incident tour <ArrowRight size={16} /></button><button onClick={close}>Open command center</button></div><small>Synthetic telemetry · deterministic agent actions · no cluster or API key required</small></div></section></div>;
}

function TourCoach({ step, tour, next, close }: { step: number; tour: { view: View; label: string; title: string; copy: string }[]; next: () => void; close: () => void }) {
  const item = tour[step];
  return <aside className="tour-coach"><div className="tour-progress"><span>INCIDENT TOUR</span><div>{tour.map((_, index) => <i className={index <= step ? 'active' : ''} key={index} />)}</div><button onClick={close} aria-label="Close tour"><X size={14} /></button></div><p>{step + 1} OF {tour.length} · {item.label}</p><h2>{item.title}</h2><span>{item.copy}</span><div className="tour-actions"><button onClick={close}>Exit tour</button><button onClick={next}>{step === tour.length - 1 ? 'Finish' : 'Next'}<ArrowRight size={14} /></button></div></aside>;
}

export default App;
