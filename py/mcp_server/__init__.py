"""Built-in MCP (Model Context Protocol) server for Workflow Studio.

The endpoint is POST /wfm/mcp on ComfyUI's own server (Streamable HTTP, JSON responses only,
no sessions). It is off by default and always requires the bearer token shown in the
Settings tab. See MCP_INTEGRATION_PLAN.md for the design notes.
"""
