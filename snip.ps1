# PowerShell wrapper — forwards all args to cli.js
$dir = Split-Path -Parent $MyInvocation.MyCommand.Definition
& node (Join-Path $dir 'cli.js') @Args
