# Beaconing

I check the timing of repeated connections between one lab host and one external address. A program that checks in on a schedule can leave similar gaps between connections. I compare the spread of those gaps with their average. I check update jobs and monitoring first because they can look the same.

I use [the search](beaconing_search.spl) on connection starts. I map src, dest, src_zone, dest_zone and event_type first. I sort each pair by time and subtract consecutive timestamps. I start with eight or more intervals and a standard deviation no greater than 10% of the mean. These are settings I chose for review.

I run `sh beacon.sh regular` and `sh beacon.sh random` from this directory. Each prints synthetic CSV covering a ten-minute window. The regular series uses 30 seconds between rows. I import each separately in a scratch index with epoch mapped to _time in seconds. I select all time and filter on sample for one series at a time. I inspect the statistics before filtering as well. I keep these inputs separate from live evidence.

## Lab result

In the [2026-12-23 lab run](../../docs/lab-runs/2026-12-23.md) the workstation made 11 regular connection attempts to one test address and 11 irregular ones to another, at the same time.

- Regular gaps varied by less than 0.1%, so the search reported the pair.
- Irregular gaps varied by 48.9%, so the search stayed quiet.
