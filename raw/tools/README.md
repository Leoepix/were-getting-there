# Claude's session tools

For Claude Code cloud sessions on this repository. Nothing here is part of the game.

- **Agent-Reach 1.6.3**: a skill that searches and reads public web pages. It never posts.
- **Blender + mcp-for-blender 2.7.1**: Claude drives a hidden Blender, with the free Poly Haven library on.

`setup.sh` installs both (`.claude/settings.json` runs it when a session starts). `.mcp.json` starts Blender
through `blender-mcp.sh`. Outside a cloud session nothing is installed.

The environment's network has to allow package managers, `api.polyhaven.com`, `dl.polyhaven.org` and,
for YouTube search, `www.youtube.com`. On a first install the Blender server can take longer than
Claude waits; a new or resumed session finds it.
