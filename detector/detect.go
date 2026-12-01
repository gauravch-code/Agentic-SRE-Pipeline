package main

import (
	"fmt"
	"time"
)

// Kinds match the controller's AlertKind.
const (
	MemoryPressure = "memory_pressure"
	OOMKilled      = "oom_killed"
	CrashLoop      = "crash_loop"
)

type Target struct {
	Namespace  string `json:"namespace"`
	Deployment string `json:"deployment"`
}

type Alert struct {
	Target    Target   `json:"target"`
	Container string   `json:"container"`
	Kind      string   `json:"kind"`
	Percent   *float64 `json:"percent,omitempty"`
}

// Sample is what we know about one container of one pod at one moment.
type Sample struct {
	Target        Target
	PodUID        string
	Container     string
	Restarts      int32
	LastOOM       bool      // the last termination was an OOM kill
	LastFinished  time.Time // when that termination happened
	BackOff       bool      // currently in CrashLoopBackOff
	UsageBytes    int64     // 0 when there are no metrics
	LimitBytes    int64     // 0 when there is no limit
	MetricsWindow time.Time // timestamp of the metric; the same reading must not count twice
}

type Config struct {
	Threshold float64       // percent of the limit
	Sustained int           // distinct metric readings above the threshold
	OOMCount  int           // OOM kills inside the window; a single spike is not a pattern
	OOMWindow time.Duration // how far back OOM kills count
}

type memory struct {
	seen      bool
	restarts  int32
	high      int
	lastRead  time.Time
	lastVisit time.Time
}

// Detector turns samples into alerts. It keeps only what it needs to tell a pattern from a blip.
type Detector struct {
	cfg  Config
	mem  map[string]*memory
	ooms map[string][]time.Time // per deployment+container, so pod replacement does not lose history
}

func NewDetector(c Config) *Detector {
	return &Detector{cfg: c, mem: map[string]*memory{}, ooms: map[string][]time.Time{}}
}

func (d *Detector) Evaluate(now time.Time, samples []Sample) []Alert {
	best := map[string]Alert{} // one alert per deployment+container, most serious wins
	for _, s := range samples {
		key := s.PodUID + "/" + s.Container
		group := fmt.Sprintf("%s/%s/%s", s.Target.Namespace, s.Target.Deployment, s.Container)
		m := d.mem[key]
		if m == nil {
			m = &memory{}
			d.mem[key] = m
		}
		m.lastVisit = now

		fresh := s.Restarts > m.restarts && (m.seen || now.Sub(s.LastFinished) <= d.cfg.OOMWindow)
		if fresh && s.LastOOM {
			d.ooms[group] = append(d.ooms[group], s.LastFinished)
		}
		m.seen, m.restarts = true, s.Restarts
		d.ooms[group] = keepAfter(d.ooms[group], now.Add(-d.cfg.OOMWindow))

		raise := func(kind string, pct *float64) {
			if cur, ok := best[group]; !ok || rank(kind) > rank(cur.Kind) {
				best[group] = Alert{Target: s.Target, Container: s.Container, Kind: kind, Percent: pct}
			}
		}
		switch {
		case s.LastOOM && len(d.ooms[group]) >= d.cfg.OOMCount:
			raise(OOMKilled, nil)
		case s.BackOff && !s.LastOOM:
			raise(CrashLoop, nil)
		}
		if s.LimitBytes > 0 && s.UsageBytes > 0 && s.MetricsWindow.After(m.lastRead) {
			m.lastRead = s.MetricsWindow
			pct := float64(s.UsageBytes) / float64(s.LimitBytes) * 100
			if pct >= d.cfg.Threshold {
				m.high++
			} else {
				m.high = 0
			}
			if m.high >= d.cfg.Sustained {
				raise(MemoryPressure, &pct)
			}
		}
	}
	for k, m := range d.mem {
		if now.Sub(m.lastVisit) > 15*time.Minute {
			delete(d.mem, k)
		}
	}
	for g, ts := range d.ooms {
		if len(keepAfter(ts, now.Add(-d.cfg.OOMWindow))) == 0 {
			delete(d.ooms, g)
		}
	}
	out := make([]Alert, 0, len(best))
	for _, a := range best {
		out = append(out, a)
	}
	return out
}

func rank(kind string) int {
	return map[string]int{MemoryPressure: 1, CrashLoop: 2, OOMKilled: 3}[kind]
}

func keepAfter(ts []time.Time, cut time.Time) []time.Time {
	var out []time.Time
	for _, t := range ts {
		if t.After(cut) {
			out = append(out, t)
		}
	}
	return out
}
