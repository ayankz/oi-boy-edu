#!/usr/bin/env bash
set -euo pipefail

: "${CLOUD_RUN_HEALTH_URL:?Set the public load balancer health URL}"
: "${DEPLOY_IMAGE:?Set the image digest to deploy}"
: "${CLOUD_RUN_SERVICE:?Set the Cloud Run service}"
: "${CLOUD_RUN_PROJECT:?Set the Google Cloud project}"
: "${CLOUD_RUN_REGION:?Set the Cloud Run region}"

[[ "$DEPLOY_IMAGE" =~ @sha256:[a-f0-9]{64}$ ]] || {
  echo "Deployment requires an image digest." >&2
  exit 1
}

target=(--project "$CLOUD_RUN_PROJECT" --region "$CLOUD_RUN_REGION" --quiet)
suffix="cd-${GITHUB_RUN_ID}-${GITHUB_RUN_ATTEMPT}"
revision="$CLOUD_RUN_SERVICE-$suffix"

service=$(gcloud run services describe "$CLOUD_RUN_SERVICE" "${target[@]}" --format=json)
trusted_origin=$(jq -er '.status.url | select(test("^https://[a-zA-Z0-9.-]+$"))' <<< "$service")
previous_traffic=$(jq -er '
  .status as $status
  | [$status.traffic[] | select(.percent > 0)
     | {revision: (.revisionName // (if .latestRevision then $status.latestReadyRevisionName else null end)),
        percent}]
  | if (map(.percent) | add) != 100 or any(.[]; (.revision // "") == "")
    then error("Cannot determine the current traffic split")
    else group_by(.revision)
      | map(.[0].revision + "=" + (map(.percent) | add | tostring))
      | join(",")
    end
' <<< "$service")
echo "Previous traffic split: $previous_traffic"

check_health() {
  local expected_revision=${1:-}
  curl --fail --silent --show-error --max-time 10 "$CLOUD_RUN_HEALTH_URL" |
    jq -e --arg expected_revision "$expected_revision" '
      .status == "ok" and .service == "oi-boy-web"
      and ($expected_revision == "" or .revision == $expected_revision)
    ' > /dev/null
}

check_health

gcloud run deploy "$CLOUD_RUN_SERVICE" "${target[@]}" \
  --update-env-vars "AUTH_TRUSTED_ORIGIN=$trusted_origin" \
  --image "$DEPLOY_IMAGE" --revision-suffix "$suffix" --no-traffic --deploy-health-check

update_traffic() {
  gcloud run services update-traffic "$CLOUD_RUN_SERVICE" "${target[@]}" --to-revisions "$1"
}

if update_traffic "$revision=100"; then
  for attempt in {1..6}; do
    if check_health "$revision"; then
      echo "Health check passed for $revision."
      exit 0
    fi
    if (( attempt < 6 )); then
      sleep 5
    fi
  done
fi

echo "Promotion or public health check for $revision failed. Restoring $previous_traffic." >&2
if ! update_traffic "$previous_traffic"; then
  echo "Automatic rollback failed. Restore the logged traffic split manually." >&2
fi
exit 1
