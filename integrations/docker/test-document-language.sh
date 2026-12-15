#!/bin/sh
set -eu

image="$1"

check_language() {
    docker run --rm --entrypoint sh \
        -e API_REFERENCE_CONFIG="$1" \
        -e EXPECTED_LANGUAGE="$2" \
        "$image" -ec '
            /usr/local/bin/start.sh >/tmp/caddy.log 2>&1 &
            caddy_pid=$!
            trap "kill $caddy_pid 2>/dev/null || true; wait $caddy_pid 2>/dev/null || true" EXIT

            for attempt in 1 2 3 4 5; do
                if wget -q -O /tmp/reference.html http://127.0.0.1:8080/ 2>/dev/null; then
                    if grep -Fq "<html lang=\"$EXPECTED_LANGUAGE\">" /tmp/reference.html; then
                        exit 0
                    fi
                    printf "Expected document language %s, got: " "$EXPECTED_LANGUAGE" >&2
                    grep "<html" /tmp/reference.html >&2
                    exit 1
                fi
                sleep 1
            done

            cat /tmp/caddy.log >&2
            exit 1
        '
}

check_language undefined en
check_language '{"localization":{"locale":"fr"}}' fr
check_language '{"localization":{"locale":"zh_TW"}}' zh-TW
check_language '{"localization":{"locale":"EN_us"}}' EN-us
check_language '{"localization":{"locale":"i-Klingon"}}' i-Klingon
check_language '{"localization":{"locale":"fr_FR.UTF-8"}}' fr
check_language '{"localization":{"locale":"_"}}' en
check_language '[{"localization":{"locale":"fr"}}]' fr
check_language '[{"localization":{"locale":"fr"}},{"default":true,"localization":{"locale":"es"}}]' es
check_language '{"localization":{"locale":"de-DE-1901-1901"}}' de
check_language '{"localization":{"locale":"en-u-ca-gregory-u-nu-latn"}}' en
