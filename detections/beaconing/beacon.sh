#!/bin/sh
# Synthetic CSV only. No network connections.
set -eu
case "${1:-regular}" in regular|random) ;; *) echo "Choose regular or random" >&2; exit 2;; esac
awk -v mode="${1:-regular}" 'BEGIN {
 srand()
 print "epoch,src,dest,src_zone,dest_zone,event_type,sample"
 for(t=0;t<600;t+=(mode=="regular"?30:10+int(rand()*41)))
 print 1700000000+t ",lab-client,lab-peer,home,external,connection_start,synthetic-" mode
}'
