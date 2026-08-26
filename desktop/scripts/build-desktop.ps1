param(
    [string]$JavaHome = $env:JAVA_HOME
)

$ErrorActionPreference = 'Stop'
$frontendRoot = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$backendRoot = Join-Path (Split-Path -Parent $frontendRoot) 'taller-api'

Push-Location $frontendRoot
try {
    & npm.cmd run build:desktop:web
    if ($LASTEXITCODE -ne 0) { throw 'Falló la compilación de la interfaz de escritorio.' }

    Push-Location $backendRoot
    try {
        & .\mvnw.cmd clean package '-Pdesktop' '-DskipTests'
        if ($LASTEXITCODE -ne 0) { throw 'Falló la compilación del backend para escritorio.' }
    }
    finally {
        Pop-Location
    }

    & "$PSScriptRoot\prepare-runtime.ps1" -JavaHome $JavaHome
    if ($LASTEXITCODE -ne 0) { throw 'Falló la preparación del runtime Java.' }

    & npm.cmd run desktop:package
    if ($LASTEXITCODE -ne 0) { throw 'Falló la creación del instalador de Windows.' }
}
finally {
    Pop-Location
}
