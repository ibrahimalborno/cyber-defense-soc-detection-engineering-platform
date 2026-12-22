FROM splunk/splunk:latest
COPY --chown=splunk:splunk app /opt/splunk/etc/apps/soc_lab
USER root
RUN sed -i 's/\r$//' /opt/splunk/etc/apps/soc_lab/bin/export.sh
USER ansible
