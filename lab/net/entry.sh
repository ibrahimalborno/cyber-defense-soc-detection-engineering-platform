#!/bin/bash
# Starts one lab machine. The role is the first argument.
set -eu
case "$1" in
router)
  ip route del default 2>/dev/null || true
  ip route add blackhole 203.0.113.0/24   # test addresses, never leave the lab
  mkdir -p /tmp/rules /logs/runs; chmod 1777 /logs/runs
  for f in local tuned; do tr -d '\r' < "/rules/$f.rules" > "/tmp/rules/$f.rules"; done
  sed -E '/^rule-files:/,/^[^ ]/{/^ *- /d}; s|^default-rule-path:.*|default-rule-path: /tmp/rules|;
          s|^rule-files:|rule-files:\n  - local.rules\n  - tuned.rules|' \
      /etc/suricata/suricata.yaml > /tmp/suricata.yaml
  # Listen where traffic enters, so each packet is counted once.
  ifs=()
  for a in 10.77.50.2 10.77.11.2; do
    ifs+=(-i "$(ip -o -4 addr | awk -v a="$a/24" '$4==a{print $2}')")
  done
  vars=(--set "vars.address-groups.HOME_NET=[10.77.10.0/24,10.77.11.0/24]"
        --set 'vars.address-groups.EXTERNAL_NET=!$HOME_NET'
        # Write connection records soon after each attempt, for the timing searches.
        --set flow-timeouts.tcp.new=10 --set flow-timeouts.tcp.closed=5)
  suricata -T -c /tmp/suricata.yaml "${vars[@]}" -l /tmp > /logs/suricata-check.txt 2>&1
  rm -f /var/run/suricata.pid /logs/suricata.log
  exec suricata -c /tmp/suricata.yaml "${vars[@]}" -k none -l /logs "${ifs[@]}" ;;
server)
  ip route replace default via 10.77.10.2
  for user in labtest labtest2; do
    useradd -m -s /bin/bash "$user" 2>/dev/null || true
    echo "$user:$LAB_PASSWORD" | chpasswd
  done
  mkdir -p /run/sshd
  printf '%s\n' '$FileCreateMode 0644' 'module(load="imuxsock")' \
    'auth,authpriv.* action(type="omfile" file="/logs/auth.log" template="RSYSLOG_FileFormat")' > /tmp/rsyslog.conf
  rsyslogd -f /tmp/rsyslog.conf
  dnsmasq --no-resolv --no-hosts --address=/web.lab.example/10.77.10.10
  exec /usr/sbin/sshd -D -o PasswordAuthentication=yes -o UseDNS=no ;;
workstation) ip route replace default via 10.77.11.2; exec sleep infinity ;;
outside)     ip route replace default via 10.77.50.2; exec sleep infinity ;;
esac
