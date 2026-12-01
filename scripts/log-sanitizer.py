#!/usr/bin/env python3
"""Log sanitizer — redact IP addresses and email addresses from a log file.

Usage:
    python3 log-sanitizer.py raw.log                  # print to stdout
    python3 log-sanitizer.py raw.log -o sanitized.log # write to a file
    python3 log-sanitizer.py raw.log --ip-token [IP] --email-token [EMAIL]

Replacements (defaults):
    IPv4 / IPv6 addresses  ->  [REDACTED-IP]
    Email addresses        ->  [REDACTED-EMAIL]

The script prints a summary of how many replacements it made. It is a
helper, not a guarantee: ALWAYS read the sanitized output before sharing
it. Logs can also contain hostnames, usernames, tokens, URLs with IDs,
and other sensitive strings that a regex cannot judge for you.

Standard library only — no external dependencies.
"""

import argparse
import re
import sys
from pathlib import Path

# IPv4: four dotted octets, each validated to 0-255 by the alternation.
IPV4_RE = re.compile(
    r"\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b"
)

# IPv6: covers the full form and the compressed "::" forms (fe80::1,
# 2001:db8::ff00:42:8329, 2001:db8:85a3::8a2e:370:7334, ::1).
# The compressed pattern uses one greedy trailing sequence
# (hex, then any number of ":hex") so an address is consumed WHOLE —
# an earlier version with fixed-size alternatives matched prefixes
# like "fe80::a634" and left ":d9ff:..." behind.
# Every compressed pattern contains a literal "::", which keeps ordinary
# timestamps like 12:30:45 from being mistaken for addresses, and the
# lookarounds keep matches from starting/stopping mid-address.
_H = r"[0-9a-fA-F]{1,4}"
IPV6_RE = re.compile(
    rf"(?<![0-9a-fA-F:])(?:{_H}:){{7}}{_H}(?![0-9a-fA-F:])"          # full form
    rf"|(?<![0-9a-fA-F:])(?:{_H}:){{1,6}}:(?:{_H}(?::{_H})*)?(?![0-9a-fA-F:])"
    # ^ compressed: 1-6 groups, "::", optional trailing groups (also matches "a::")
    rf"|(?<![0-9a-fA-F:])::(?:{_H}:)*{_H}(?![0-9a-fA-F:])"           # ::1, ::a:b, ...
    rf"|(?<![0-9a-fA-F:])::(?![0-9a-fA-F:])"                          # unspecified "::"
)

# Email: local@domain.tld — deliberately simple, matches common log shapes.
EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")


def sanitize(text: str, ip_token: str, email_token: str):
    """Return (sanitized_text, stats_dict). Emails are redacted first so an
    address like user@10.0.0.1.example isn't half-eaten by the IP patterns."""
    stats = {"emails": 0, "ipv4": 0, "ipv6": 0}

    text, stats["emails"] = EMAIL_RE.subn(email_token, text)
    text, stats["ipv4"] = IPV4_RE.subn(ip_token, text)
    text, stats["ipv6"] = IPV6_RE.subn(ip_token, text)
    return text, stats


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(
        description="Redact IP and email addresses from a log file."
    )
    parser.add_argument("input", help="Path to the raw log file ('-' for stdin)")
    parser.add_argument("-o", "--output", help="Write here instead of stdout")
    parser.add_argument("--ip-token", default="[REDACTED-IP]",
                        help="Replacement for IP addresses (default: [REDACTED-IP])")
    parser.add_argument("--email-token", default="[REDACTED-EMAIL]",
                        help="Replacement for emails (default: [REDACTED-EMAIL])")
    args = parser.parse_args(argv)

    if args.input == "-":
        raw = sys.stdin.read()
        source_name = "<stdin>"
    else:
        path = Path(args.input)
        if not path.is_file():
            print(f"Error: no such file: {path}", file=sys.stderr)
            return 2
        # errors="replace" keeps one bad byte from killing the whole run.
        raw = path.read_text(encoding="utf-8", errors="replace")
        source_name = str(path)

    cleaned, stats = sanitize(raw, args.ip_token, args.email_token)

    if args.output:
        Path(args.output).write_text(cleaned, encoding="utf-8")
        print(f"Sanitized {source_name} -> {args.output}", file=sys.stderr)
    else:
        sys.stdout.write(cleaned)

    total = sum(stats.values())
    print(
        f"Replacements: {total} total "
        f"(emails: {stats['emails']}, IPv4: {stats['ipv4']}, IPv6: {stats['ipv6']})",
        file=sys.stderr,
    )
    print("Reminder: read the output before sharing it — hostnames, "
          "usernames, and tokens are NOT redacted.", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
