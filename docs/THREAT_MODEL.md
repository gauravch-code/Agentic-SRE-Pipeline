# Threat model

| What could go wrong | What stops it | Checked by |
|---|---|---|
| The model is wrong, or is talked into something | It can only pick from options the policy produced; anything else becomes "ask a person" | `test_model_nonsense_escalates`, `test_v1_planner_cannot_invent_an_action` |
| Prompt injection through pod logs | Logs are off by default; even when on, the options do not change | `test_v1_prompt_injection_in_logs_cannot_widen_the_options` |
| The controller is fully compromised | A ValidatingAdmissionPolicy inside the API server: only memory and annotations, only opted-in Deployments, only up to the cap | `lab/attack.sh`, 28 attempts on a real cluster |
| Someone forges or replays an alert | HMAC over timestamp and body, 60 s window, replay cache, NetworkPolicy | `test_bad_alerts_are_refused` |
| Two approvals, or an approval and a crash, act twice | Atomic state change; after a crash the outcome is `unknown` and is never replayed | `test_claim_is_atomic`, `test_crash_mid_action_is_reported_never_replayed` |
| It fights a person or a deploy | Writes carry the resourceVersion that was checked; undo refuses if anyone changed the Deployment | `test_undo_never_overwrites_someone_elses_change` |
| The write times out | It reads the cluster to see whether the change landed, and says `unknown` if it cannot tell | `test_timeout_after_landing_is_detected_not_repeated` |
| The fix does not help | Verified after a 60 s soak; a memory raise that still crashes is undone | `test_useless_memory_raise_is_undone` |
| A restart loop of its own making | Limits per Deployment and globally, one raise a day, then a person | `test_rate_limit_stops_a_flapping_deployment` |
| You need it to stop | Kill switch in a ConfigMap it cannot edit; unreadable means stopped | `test_kill_switch_beats_an_approval` |

## Not covered

* **Node capacity.** It does not check free memory on the nodes. The cap is the only bound, so a raise can leave a pod unschedulable; that fails verification and is undone.
* **Data loss on restart.** It cannot know what your app keeps in memory. That is why Deployments opt in.
* **Audit log.** Entries are hash-chained, so an edited entry is detected. Someone with write access to the volume could still delete the tail or rebuild the whole chain. Ship it elsewhere if you need more.
* **The detector's secret.** Anyone who can read Secrets in the agent's namespace can send alerts.
* **NetworkPolicy** only works if your network plugin enforces it.
* **The OpenAI planner** is tested against a fake server, not the live service.
