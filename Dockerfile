# Overlook's image: the static binary GoReleaser built for the platform, and
# the CA certificates it checks HTTPS sources with, and nothing else.
#
# It needs no volume: with none it starts without its memory and says why.
# Mount the folder that holds overlook.yaml, and icons/ and custom.css if you
# have them, read-only at /etc/overlook. To keep its memory (ADR 0022), mount a
# folder user 65532 can write in and name it in the config's memory: path.
# TZ says when today starts: the zone database is inside the binary.

# Only the certificates are taken from it, so it runs nothing and one serves
# every platform.
FROM --platform=$BUILDPLATFORM alpine:3.25.0@sha256:69447917796609cfd4bc55d0e4989e311549510ca3c5ee4eb768e25dce5f78bc AS certs

FROM scratch
ARG TARGETPLATFORM
COPY --from=certs /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/
COPY $TARGETPLATFORM/overlook /overlook
# overlook.yaml is read from here, by default.
WORKDIR /etc/overlook
# A user with no rights to anything, as distroless's nonroot is.
USER 65532:65532
EXPOSE 8080
ENTRYPOINT ["/overlook"]
