FROM ubuntu:24.04
RUN apt-get update && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
    suricata nmap openssh-server openssh-client sshpass rsyslog dnsmasq \
    iproute2 iputils-ping netcat-openbsd dnsutils python3 && rm -rf /var/lib/apt/lists/*
COPY entry.sh act.sh report.py /lab/
RUN sed -i 's/\r$//' /lab/* && chmod +x /lab/*.sh
ENTRYPOINT ["/lab/entry.sh"]
