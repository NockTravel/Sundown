#!/bin/sh
# contact sheets of every car: cars.sh <outprefix> [view...]
cd "$(dirname "$0")/.." && npx esbuild test/car.ts --bundle --format=iife --alias:three=./app/node_modules/three --outfile=/tmp/cartest.js --log-level=error 2>/dev/null || npx esbuild test/car.ts --bundle --format=iife --outfile=/tmp/cartest.js --log-level=error || exit 1
o=$1; shift; set -- "$@"; a=""
for v in "$@"; do python3 test/shot.py "$o$v.jpg" "go(CARS.filter(c=>c!='vanrig').map(car=>({car})),5,'$v')"; done
