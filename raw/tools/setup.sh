#!/bin/bash
# Installs Claude's two extra tools in a Linux cloud session: Agent-Reach and Blender with its MCP server.
# Usage: setup.sh [agent_reach|blender_mcp]   (both when none is given)
# What is already there is skipped. A failure never stops a session; see /tmp/wgt-tools-*.log.
[ "$CLAUDE_CODE_REMOTE" = true ] || exit 0   # never installs on a person's own computer
export PATH="$HOME/.local/bin:$PATH" DEBIAN_FRONTEND=noninteractive UV_SYSTEM_CERTS=1

agent_reach() {
  command -v agent-reach >/dev/null && [ -e "$HOME/.claude/skills/agent-reach" ] && return 0
  mkdir -p "$HOME/.claude"
  uv tool install -q --force --python 3.12 \
    "git+https://github.com/Panniantong/agent-reach@6b0b283ef90c6078ba1e49d84bfd8b1b24b05722"
  AGENT_REACH_LANG=en agent-reach setup >/dev/null
}

blender_mcp() {
  if ! command -v blender >/dev/null || ! command -v xvfb-run >/dev/null; then
    dpkg --configure -a >/dev/null; apt-get update -q >/dev/null || true
    apt-get install -y -q --no-install-recommends \
      blender python3-numpy python3-requests libgl1-mesa-dri xvfb xauth >/dev/null
  fi
  command -v mcp-for-blender >/dev/null || uv tool install -q --force --python 3.12 mcp-for-blender==2.7.1
  version=$(blender --version | grep -oPm1 '\d+\.\d+')
  dir="$HOME/.config/blender/$version"
  [ -f "$dir/config/userpref.blend" ] && compgen -G "$dir/scripts/addons/*blender*mcp*" >/dev/null && return 0
  mcp-for-blender install-addon --addons-dir "$dir/scripts/addons" >/dev/null
  # The free Poly Haven library on; Ubuntu's Blender has no denoiser
  blender --background --python-exit-code 1 --python-expr "import bpy; p = bpy.context.preferences
bpy.ops.preferences.addon_enable(module='blender_mcp')
p.addons['blender_mcp'].preferences.use_polyhaven = True; p.view.show_splash = False
bpy.context.scene.cycles.use_denoising = False
bpy.ops.wm.save_userpref(); bpy.ops.wm.save_homefile()" >/dev/null
}

for part in ${1:-agent_reach blender_mcp}; do
  export -f "$part"
  # one installer at a time per part: the session hook and the MCP launcher can both ask
  flock "/tmp/wgt-tools-$part.lock" timeout 240 bash -ec "$part" >"/tmp/wgt-tools-$part.log" 2>&1 \
    || echo "$part: not set up, see /tmp/wgt-tools-$part.log" &
done
wait
exit 0
