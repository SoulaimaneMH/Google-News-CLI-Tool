$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$IndexJs = Join-Path $ScriptDir "index.js"

# Try to find node in PATH
$NodePath = Get-Command node -ErrorAction SilentlyContinue
if ($NodePath) {
    node "$IndexJs" $args
} else {
    # Check for Playwright node fallback
    $PlaywrightNode = "C:\Users\LENOVO\AppData\Local\ms-playwright-go\1.57.0\node.exe"
    if (Test-Path $PlaywrightNode) {
        & $PlaywrightNode "$IndexJs" $args
    } else {
        Write-Host -ForegroundColor Red "Error: Node.js is not installed on this system."
        Write-Host -ForegroundColor Yellow "Please install Node.js (https://nodejs.org/) to run this command-line application."
        exit 1
    }
}
