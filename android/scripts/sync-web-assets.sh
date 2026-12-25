#!/usr/bin/env bash
set -euo pipefail

# Synchronize the authoritative tenant Travel CRM website from root public/
# into android/app/src/main/assets/travel-crm-website/.
#
# Preserves Android-specific files (such as README.md).
# Explicitly excludes public/master-admin/, public/assets/aistudio/, and .nojekyll.

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
SRC_DIR="${REPO_ROOT}/public"
DEST_DIR="${REPO_ROOT}/android/app/src/main/assets/travel-crm-website"

CORE_FILES=(
  "index.html"
  "app.js"
  "styles.css"
  "firebase-sync.js"
  "sync-core.js"
  "sw.js"
)

echo "Source:      ${SRC_DIR}"
echo "Destination: ${DEST_DIR}"

if [[ ! -d "${SRC_DIR}" ]]; then
  echo "::error::Authoritative website source directory not found: ${SRC_DIR}" >&2
  exit 1
fi

for f in "${CORE_FILES[@]}"; do
  if [[ ! -f "${SRC_DIR}/${f}" ]]; then
    echo "::error::Missing required source file: public/${f}" >&2
    exit 1
  fi
done

if [[ ! -d "${SRC_DIR}/assets" ]]; then
  echo "::error::Missing required source assets directory: public/assets" >&2
  exit 1
fi

mkdir -p "${DEST_DIR}"

# 1. Copy core tenant website files
for f in "${CORE_FILES[@]}"; do
  cp -f "${SRC_DIR}/${f}" "${DEST_DIR}/${f}"
done

# 2. Synchronize public/assets/ excluding design reference screenshots (aistudio/)
rm -rf "${DEST_DIR}/assets"
mkdir -p "${DEST_DIR}/assets"
(
  cd "${SRC_DIR}/assets"
  find . -type f ! -path './aistudio/*' ! -path './aistudio' ! -name '*.zip' ! -name '.DS_Store' | sort | while IFS= read -r rel_file; do
    rel_clean="${rel_file#./}"
    mkdir -p "${DEST_DIR}/assets/$(dirname "${rel_clean}")"
    cp -f "${SRC_DIR}/assets/${rel_clean}" "${DEST_DIR}/assets/${rel_clean}"
  done
)

# 3. Safety guards: ensure Master Admin, reference screenshots, and stray/stale files are absent
rm -rf "${DEST_DIR}/master-admin" "${DEST_DIR}/assets/aistudio"
rm -f "${DEST_DIR}/.nojekyll"

for entry in "${DEST_DIR}"/*; do
  [[ -e "${entry}" ]] || continue
  base_name="$(basename "${entry}")"
  if [[ "${base_name}" == "assets" || "${base_name}" == "README.md" ]]; then
    continue
  fi
  keep=0
  for cf in "${CORE_FILES[@]}"; do
    if [[ "${base_name}" == "${cf}" ]]; then
      keep=1
      break
    fi
  done
  if [[ "${keep}" -eq 0 ]]; then
    echo "Removing stale file/directory from Android assets: ${base_name}"
    rm -rf "${entry}"
  fi
done

if [[ -e "${DEST_DIR}/master-admin" ]]; then
  echo "::error::Security/scope violation: master-admin must not exist in ${DEST_DIR}" >&2
  exit 1
fi
if [[ -e "${DEST_DIR}/assets/aistudio" ]]; then
  echo "::error::Asset bloat violation: assets/aistudio must not exist in ${DEST_DIR}" >&2
  exit 1
fi

# 4. Verify Android-specific README.md is preserved
if [[ ! -f "${DEST_DIR}/README.md" ]]; then
  echo "::error::Android-specific file missing after sync: ${DEST_DIR}/README.md" >&2
  exit 1
fi

# 5. Byte-for-byte SHA-256 verification of core files and assets
sha256_file() {
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$1" | awk '{print $1}'
  else
    shasum -a 256 "$1" | awk '{print $1}'
  fi
}

echo ""
echo "=== SHA-256 Sync Verification ==="
for f in "${CORE_FILES[@]}"; do
  src_hash="$(sha256_file "${SRC_DIR}/${f}")"
  dst_hash="$(sha256_file "${DEST_DIR}/${f}")"
  if [[ "${src_hash}" != "${dst_hash}" ]]; then
    echo "::error::Checksum mismatch for ${f}: src=${src_hash} dst=${dst_hash}" >&2
    exit 1
  fi
  dst_size="$(wc -c < "${DEST_DIR}/${f}" | tr -d ' ')"
  printf "  OK  %-20s %8s bytes  sha256:%s\n" "${f}" "${dst_size}" "${dst_hash:0:12}"
done

ASSET_COUNT=0
while IFS= read -r rel_file; do
  rel_clean="${rel_file#./}"
  src_hash="$(sha256_file "${SRC_DIR}/assets/${rel_clean}")"
  dst_hash="$(sha256_file "${DEST_DIR}/assets/${rel_clean}")"
  if [[ "${src_hash}" != "${dst_hash}" ]]; then
    echo "::error::Asset checksum mismatch for assets/${rel_clean}" >&2
    exit 1
  fi
  dst_size="$(wc -c < "${DEST_DIR}/assets/${rel_clean}" | tr -d ' ')"
  printf "  OK  %-20s %8s bytes  sha256:%s\n" "assets/${rel_clean}" "${dst_size}" "${dst_hash:0:12}"
  ASSET_COUNT=$((ASSET_COUNT + 1))
done < <(cd "${DEST_DIR}/assets" && find . -type f | sort)

if [[ "${ASSET_COUNT}" -eq 0 ]]; then
  echo "::error::No asset files were synchronized into ${DEST_DIR}/assets" >&2
  exit 1
fi

# 6. Verify latest Accounts module markers exist in synchronized Android assets
echo ""
echo "=== Accounts Module Presence Check ==="
verify_marker() {
  local file="$1"
  local pattern="$2"
  if ! grep -Fq "${pattern}" "${DEST_DIR}/${file}"; then
    echo "::error::Latest Accounts module check failed: '${pattern}' not found in ${DEST_DIR}/${file}" >&2
    exit 1
  fi
  echo "  OK  ${file} contains '${pattern}'"
}

verify_marker "app.js" "id: 'ACCOUNTS'"
verify_marker "app.js" "function renderAccountsSection()"
verify_marker "app.js" "function renderAccountsPnlSheetHtml("
verify_marker "app.js" "function renderAccountsBalanceSheetHtml("
verify_marker "app.js" "Profit &amp; Loss Statement"
verify_marker "app.js" "BALANCE SHEET"

verify_marker "index.html" "id: 'ACCOUNTS'"
verify_marker "index.html" "function renderAccountsSection()"
verify_marker "index.html" "acct-pl-frame"
verify_marker "index.html" "acct-bs-sheet"

verify_marker "styles.css" ".acct-pl-frame"
verify_marker "styles.css" ".acct-bs-sheet"

echo ""
echo "SUCCESS: Synchronized ${#CORE_FILES[@]} core files and ${ASSET_COUNT} asset file(s) from public/ to android/app/src/main/assets/travel-crm-website/"
