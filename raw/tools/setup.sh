#!/bin/bash
# Installs Claude's web reading skill, Agent-Reach, in a Linux cloud session.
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

export -f agent_reach
flock /tmp/wgt-tools-agent_reach.lock timeout 240 bash -ec agent_reach >/tmp/wgt-tools-agent_reach.log 2>&1 \
  || echo "agent_reach: not set up, see /tmp/wgt-tools-agent_reach.log"
exit 0
