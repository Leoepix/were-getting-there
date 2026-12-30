#!/bin/bash
# What .mcp.json starts: one hidden Blender (reopened if it crashes), then the MCP server. Usage reports are off.
export PATH="$HOME/.local/bin:$PATH" DISABLE_TELEMETRY=true BLENDERMCP_NO_UPDATE_CHECK=1
bash "$(dirname "$0")/setup.sh" blender_mcp >&2
command -v mcp-for-blender >/dev/null && command -v xvfb-run >/dev/null || { echo "Blender tools are not installed" >&2; exit 1; }
setsid -f flock -n -o /tmp/hidden-blender.lock bash -c 'for i in {1..9}; do
  xvfb-run -a -n 760 -s "-screen 0 1600x1000x24" blender --window-geometry 0 0 1600 1000; sleep 1
done' >> /tmp/hidden-blender.log 2>&1
for i in {1..80}; do (: < /dev/tcp/127.0.0.1/9876) 2> /dev/null && break; sleep .25; done
exec mcp-for-blender
