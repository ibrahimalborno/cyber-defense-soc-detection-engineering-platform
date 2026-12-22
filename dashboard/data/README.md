# Live run inputs

I put sanitized files from one run here. I use UTF-8 and keep the headers in CSV files. I use Unix seconds or ISO 8601 timestamps with a UTC offset.

- `eve.json` is Suricata EVE JSON, one object per line. I keep the timestamp, alert signature, signature ID, source and destination IP fields. Only alert events appear. I can add my reviewed verdict as a top-level `verdict` field.
- `splunk.csv` is my results export. I keep `_time`, `rule_name`, `src`, `dest` and, if available, `sid` and `verdict`. I can use the failed-login search export directly with `_time`, `src` and `failed_attempts`. I supply the rule name for other searches. I exclude copies of the EVE alerts already in the first file.
- I include a unique `alert_id` per confirmed Splunk alert or set `is_alert` to true on one row per confirmed alert. Repeated IDs count once. An unmarked search result appears in the table but does not count as a confirmed alert.
- Optionally, I put my reviewed test log in `tests.csv` with columns `test_id,outcome`. I use one unique ID per executed case and one of `caught`, `missed` or `pending`. I include cases with no alerts. Pending cases count toward tests run only.

I leave out passwords, tokens and unrelated fields. I use consistent aliases for sensitive hosts. The files here now come from the [lab run on 2026-12-22](../../docs/lab-runs/2026-12-22.md) and hold lab addresses only. New files stay out of Git unless I add them on purpose. Both generated HTML files contain the displayed values, so I review them before sharing.
