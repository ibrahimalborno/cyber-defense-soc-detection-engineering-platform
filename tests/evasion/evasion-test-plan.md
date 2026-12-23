# Slow scan review

I use saved, labeled events only. I keep the original sensor configuration unchanged.

1. I compare the existing SID 1000002 records with a saved burst sample.
2. I review a saved spread-out sample from the same observation point.
3. I compare both with the candidate in [local-rules-v2.txt](local-rules-v2.txt).
4. I repeat both reviews with routine traffic and document missing fields.

| Sample | Port scan rule (SID 1000002) | Slow scan search | Verdict |
| --- | --- | --- | --- |
| Fast scan, 1,000 ports | 1 alert | Not run for this sample | Caught by the rule |
| Slow scan, 24 ports about 2.5 seconds apart | Quiet | 24 different ports | Caught by the search |
| 24 connections to one port | Quiet | Quiet | No false alarm |

These results come from the [2026-12-23 lab run](../../docs/lab-runs/2026-12-23.md).

I use 20 distinct ports in one five-minute bucket as a candidate review cutoff. I chose it for comparison. One lab run is too small to set a baseline. I keep the original SID active and review this separate SPL result alongside it.
