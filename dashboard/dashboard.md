# SOC dashboard

I use [the dashboard](index.html) to review one live run. I see my test totals, confirmed alerts, caught and missed cases, the alert table and a timeline in UTC. The website shows the same records in its [SOC dashboard section](../site/index.html#dashboard). I keep the browser simulation separate.

## Regenerate

1. I put my sanitized Suricata log and Splunk export in [data](data/README.md). I remove files from earlier runs first.
2. I add my optional test log when I have checked the outcomes. An alert log alone cannot show tests that produced no alert. I use a dash for unknown totals or fields. I leave missing verdicts as Unreviewed.
3. From the repository root I run `python dashboard/build_dashboard.py` with Python 3.10 or newer. I use only the standard library.
4. I open `dashboard/index.html` and `site/index.html#dashboard` in my browser. I check the dates, aliases, verdicts and counts before I publish either file.

Each EVE alert counts once. I count a Splunk alert only with confirmation in the export. A search result can be a time bucket, so I keep its exported timestamp. I sort the records by time. I use only the reviewed test log for caught and missed totals. Several alerts can belong to one test.

I remove the input files and run the command again to restore both empty views. I keep the data README.

I search by host, rule, timestamp or SID. I open a record from the table or timeline, set a case state and assessment, and save a text report before leaving. Notes and assessments are temporary. I review downloaded files for sensitive fields before sharing. The table uses Suricata severity 1, 2 and 3 for High, Medium and Low. I use named Splunk severity values. I leave missing levels Unknown.
