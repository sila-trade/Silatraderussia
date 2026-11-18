# Sila's backups (backup.sh): PostgreSQL's own tools and age, which encrypts each backup to a public key whose private
# half stays off this host.
FROM postgres:16-alpine
RUN apk add --no-cache age
COPY backup.sh restore.sh /usr/local/bin/
# the backups' volume takes this directory's owner when it is first made
RUN mkdir -p /backups && chown postgres:postgres /backups
USER postgres
ENTRYPOINT ["backup.sh"]
