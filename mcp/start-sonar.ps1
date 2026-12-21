Set-Location $PSScriptRoot\..
node --env-file=.env --import tsx mcp/sonar-server.ts
