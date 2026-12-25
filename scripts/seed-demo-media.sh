#!/usr/bin/env bash
# Puts the photographs behind the demo galleries and portfolio, and a
# placeholder PDF behind each demo invoice, into the local MinIO bucket.
# Companion to seed-demo.sql, which writes the rows that point at them;
# `make seed` runs the two in a row.
#
#     scripts/seed-demo-media.sh [subdomain]      (default: shahinrashidbayli)
#
# The rows name their files `…/seed-<stock>-<uuid>.jpg`, plus the `thumb_` and
# `wm_` derivatives the API would have made; <stock> is one of the CC0
# stand-ins the web app ships in apps/web/public/landing/stock or
# apps/web/public/brand. This reads the keys back from the database, renders
# each derivative with SeedDemoMedia.java and each invoice placeholder with
# SeedDemoInvoicePdf.java, and uploads them, so it needs nothing but what a
# dev box already has: Docker, a JDK, curl and macOS's `sips` (Java's ImageIO
# cannot read WebP).
#
# DEVELOPMENT ONLY: it talks to the compose Postgres and to MinIO on
# localhost:9000. No credentials are written here: psql connects over the
# container's local socket, and the MinIO keys are read from the running
# container, so infra/docker-compose.yml stays their one source.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SUBDOMAIN="${1:-shahinrashidbayli}"
STOCK_DIRS=("$ROOT/apps/web/public/landing/stock" "$ROOT/apps/web/public/brand")
COMPOSE_FILE="$ROOT/infra/docker-compose.yml"
export S3_URL="http://localhost:9000/fotolio-media-dev"

for tool in docker java curl sips; do
    if ! command -v "$tool" >/dev/null; then
        echo "seed-media: needs '$tool' to render the demo photos." >&2
        exit 1
    fi
done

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

# A missing source must stop the run: sips only prints "not a valid file -
# skipping" and exits 0, which once left every seeded photo without a file
# after the landing redesign removed the images the seed named.
mkdir -p "$WORK/src" "$WORK/out"
cut -f3 "$WORK/keys.tsv" | sort -u | while read -r name; do
    file=""
    for dir in "${STOCK_DIRS[@]}"; do
        if [ -f "$dir/$name.webp" ]; then file="$dir/$name.webp"; break; fi
    done
    if [ -z "$file" ]; then
        echo "seed-media: no $name.webp in ${STOCK_DIRS[*]} — scripts/seed-demo.sql names a photo the web app no longer ships." >&2
        exit 1
    fi
    sips -s format jpeg -s formatOptions 90 "$file" --out "$WORK/src/$name.jpg" >/dev/null
done
java -Djava.awt.headless=true "$ROOT/scripts/SeedDemoMedia.java" "$WORK/src" "$WORK/out" "$LABEL"

upload() {
    curl -fsS -o /dev/null --aws-sigv4 "aws:amz:us-east-1:s3" --user "$S3_CREDS" \
        -H "Content-Type: image/jpeg" -H "x-amz-content-sha256: UNSIGNED-PAYLOAD" \
        -T "$WORK/out/$3/$2.jpg" "$S3_URL/$1"
}
export -f upload

tr '\t' ' ' < "$WORK/keys.tsv" | xargs -P 8 -n 3 bash -c 'upload "$@"' _
echo "seed-media: uploaded $(wc -l < "$WORK/keys.tsv" | tr -d ' ') photos to MinIO for '$SUBDOMAIN'."

# One line per invoice: key, number, issuer, buyer, total in cents.
db > "$WORK/invoices.tsv" <<'SQL'
SELECT i.pdf_r2_key, i.invoice_number, i.issuer_business_name, i.buyer_name, i.total_cents
FROM invoices i JOIN tenants t ON t.id = i.tenant_id
WHERE t.subdomain = :'subdomain' AND i.pdf_r2_key IS NOT NULL;
SQL
if [ ! -s "$WORK/invoices.tsv" ]; then
    exit 0
fi
cut -f2- "$WORK/invoices.tsv" > "$WORK/invoices-pdf.tsv"
java "$ROOT/scripts/SeedDemoInvoicePdf.java" "$WORK/invoices-pdf.tsv" "$WORK/pdf"

upload_pdf() {
    curl -fsS -o /dev/null --aws-sigv4 "aws:amz:us-east-1:s3" --user "$S3_CREDS" \
        -H "Content-Type: application/pdf" -H "x-amz-content-sha256: UNSIGNED-PAYLOAD" \
        -T "$WORK/pdf/$2.pdf" "$S3_URL/$1"
}
export -f upload_pdf

cut -f1,2 "$WORK/invoices.tsv" | tr '\t' ' ' | xargs -P 8 -n 2 bash -c 'upload_pdf "$@"' _
echo "seed-media: uploaded $(wc -l < "$WORK/invoices.tsv" | tr -d ' ') invoice PDFs to MinIO for '$SUBDOMAIN'."
