#!/usr/bin/env bash
# Assembles parts/* into ONE self-contained index.html (no external files, libs, fonts or audio).
set -e
cd "$(dirname "$0")"
{
cat <<'HEAD'
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#02050d">
<meta name="description" content="Welcome, 2027 — a cinematic, interactive New Year experience. A rocket launches, destroys 2026 and reveals a spectacular glowing 2027.">
<title>Welcome, 2027 — A Cinematic New Year Experience</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%2305091c'/%3E%3Ctext x='32' y='43' font-size='30' font-family='Arial Black,Arial' font-weight='900' text-anchor='middle' fill='%23f3c15a'%3E27%3C/text%3E%3C/svg%3E">
<style>
HEAD
cat parts/style.css
echo '</style>'
echo '</head>'
echo '<body>'
cat parts/body.html
echo '<script>'
echo "(function(){'use strict';"
cat parts/audio.js parts/core.js parts/hero.js parts/story.js parts/main.js
echo '})();'
echo '</script>'
echo '</body>'
echo '</html>'
} > index.html
node -e "
const s=require('fs').readFileSync('index.html','utf8');
const m=s.match(/<script>([\s\S]*)<\/script>/);
new Function(m[1]);
console.log('syntax OK, bytes:',s.length);
"
