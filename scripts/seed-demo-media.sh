#!/usr/bin/env bash
# Puts the photographs behind the demo galleries and portfolio into the local
# MinIO bucket. Companion to seed-demo.sql, which writes the rows that point
# at them; `make seed` runs the two in a row.
#
#     scripts/seed-demo-media.sh [subdomain]      (default: shahinrashidbayli)
#
# The rows name their files `…/seed-<stock>-<uuid>.jpg`, plus the `thumb_` and
# `wm_` derivatives the API would have made; <stock> is one of the CC0
# stand-ins in apps/web/public/landing/stock. This reads the keys back from
# the database, renders each derivative with SeedDemoMedia.java and uploads
# it, so it needs nothing but what a dev box already has: Docker, a JDK, curl
# and something that decodes WebP, which Java's ImageIO cannot — macOS's
# `sips`, or on Linux `dwebp` (package `webp`) or ImageMagick.
#
# DEVELOPMENT ONLY: it talks to the compose Postgres and to MinIO on
# localhost:9000. No credentials are written here: psql connects over the
# container's local socket, and the MinIO keys are read from the running
# container, so infra/docker-compose.yml stays their one source.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SUBDOMAIN="${1:-shahinrashidbayli}"
STOCK="$ROOT/apps/web/public/landing/stock"
COMPOSE_FILE="$ROOT/infra/docker-compose.yml"
export S3_URL="http://localhost:9000/fotolio-media-dev"

for tool in docker java curl; do
    if ! command -v "$tool" >/dev/null; then
        echo "seed-media: needs '$tool' to render the demo photos." >&2
        exit 1
    fi
done

# WebP -> something ImageIO reads: decode <webp> to <stem>.jpg or <stem>.png.
# `sips` ships with macOS only; without a fallback `make seed` failed on every
# Linux box after the SQL had already run. dwebp cannot write JPEG, so it
# leaves a PNG and SeedDemoMedia encodes the original itself.
if command -v sips >/dev/null; then
    decode_webp() { sips -s format jpeg -s formatOptions 90 "$1" --out "$2.jpg" >/dev/null; }
elif command -v dwebp >/dev/null; then
    decode_webp() { dwebp -quiet "$1" -o "$2.png"; }
elif command -v magick >/dev/null; then
    decode_webp() { magick "$1" -quality 90 "$2.jpg"; }
elif command -v convert >/dev/null; then
    decode_webp() { convert "$1" -quality 90 "$2.jpg"; }
else
    echo "seed-media: needs a WebP decoder to render the demo photos:" \
        "sips (macOS), dwebp (apt/brew package 'webp') or ImageMagick." >&2
    exit 1
fi

S3_CREDS="$(docker compose -f "$COMPOSE_FILE" exec -T minio \
    sh -c 'printf "%s:%s" "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD"')"
export S3_CREDS

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
export WORK

db() {
    docker compose -f "$COMPOSE_FILE" exec -T postgres \
        psql -U postgres -d centralidp -v ON_ERROR_STOP=1 -X -q -At -F $'\t' -v subdomain="$SUBDOMAIN"
}

# One line per object: key, variant (orig | thumb | wm | wmthumb), stock name.
db > "$WORK/keys.tsv" <<'SQL'
WITH t AS (SELECT id FROM tenants WHERE subdomain = :'subdomain'),
src AS (
    SELECT dp.r2_key, dp.thumbnail_key, dp.watermark_key
    FROM delivery_photos dp JOIN t ON t.id = dp.tenant_id
    UNION ALL
    SELECT p.r2_key, p.thumbnail_key, NULL
    FROM photos p JOIN t ON t.id = p.tenant_id
)
SELECT k.key, k.variant, substring(src.r2_key FROM '/seed-(.+)-[0-9a-f-]{36}\.jpg$')
FROM src
CROSS JOIN LATERAL (VALUES
    (src.r2_key, 'orig'),
    (src.thumbnail_key, 'thumb'),
    (src.watermark_key, 'wm'),
    -- ThumbnailService.thumbnailKeyFor(watermarkKey)
    (regexp_replace(src.watermark_key, '/([^/]+)$', '/thumb_\1'), 'wmthumb')
) AS k(key, variant)
WHERE src.r2_key ~ '/seed-' AND k.key IS NOT NULL;
SQL

if [ ! -s "$WORK/keys.tsv" ]; then
    echo "seed-media: no seeded photos for '$SUBDOMAIN' — run scripts/seed-demo.sql first." >&2
    exit 1
fi

# What DeliveryPhotoProcessor.watermarkLabel() would tile: the studio's name,
# else the owner's, else the subdomain.
LABEL="$(db <<'SQL'
SELECT COALESCE(NULLIF(t.business_name, ''), NULLIF(u.full_name, ''), t.subdomain)
FROM tenants t
LEFT JOIN users u ON u.tenant_id = t.id AND u.staff_role = 'OWNER'
WHERE t.subdomain = :'subdomain';
SQL
)"

mkdir -p "$WORK/src" "$WORK/out"
cut -f3 "$WORK/keys.tsv" | sort -u | while read -r name; do
    decode_webp "$STOCK/$name.webp" "$WORK/src/$name"
done
java -Djava.awt.headless=true "$ROOT/scripts/SeedDemoMedia.java" "$WORK/src" "$WORK/out" "$LABEL"

upload() {
    curl -fsS -o /dev/null --aws-sigv4 "aws:amz:us-east-1:s3" --user "$S3_CREDS" \
        -H "Content-Type: image/jpeg" -H "x-amz-content-sha256: UNSIGNED-PAYLOAD" \
        -T "$WORK/out/$3/$2.jpg" "$S3_URL/$1"
}
export -f upload

tr '\t' ' ' < "$WORK/keys.tsv" | xargs -P 8 -n 3 bash -c 'upload "$@"' _
echo "seed-media: uploaded $(wc -l < "$WORK/keys.tsv" | tr -d ' ') files to MinIO for '$SUBDOMAIN'."
