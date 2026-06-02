# deploy_functions.sh
# Define functions
# Route traffic function
#!/bin/bash

route_traffic() {
    echo "Routing traffic to $1"
    case $1 in
        "blue")
            upstreams="[{\"dial\":\"zerodowndeploy-blue:3000\"}]"
            ;;
        "green")
            upstreams="[{\"dial\":\"zerodowndeploy-green:3000\"}]"
            ;;
        *)
            echo "Invalid traffic route: $1"
            return 1
            ;;
    esac
    if ! docker compose exec zerodowndeploy-caddy curl \
        -H "Content-Type: application/json" \
        -d "$upstreams" \
        -X PATCH http://localhost:2019/config/apps/http/servers/srv0/routes/0/handle/0/upstreams; then
        echo "Traffic routing for $1 failed."
        return 1
    fi
    echo "Traffic routing for $1 succeeded."
}
# Start a container
up() {
    echo "Starting $1"
    container="zerodowndeploy-$1"
    docker compose up -d "$container"
}
# Stop a container
down() {
    echo "Stopping $1"
    container="zerodowndeploy-$1"
    docker compose down "$container"
}
# Healthcheck function
wait_healthy() {
    echo "Waiting for $1 to be healthy"
    container="zerodowndeploy-$1"
    for i in {1..30}; do  # Retry 30 times
        if docker compose exec "$container" \
            curl -I --fail-with-body http://localhost:3000/health >/dev/null 2>&1; then
            echo "$1 is healthy"
            return 0
        else
            echo "Health check failed for $1 (attempt $i/30)"
            sleep 2
        fi
    done

    echo "$1 failed to become healthy after 30 retries"
    return 1  # Explicitly return failure if the health check fails
}
