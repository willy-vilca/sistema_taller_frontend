param(
    [string]$JavaHome = $env:JAVA_HOME
)

$ErrorActionPreference = 'Stop'
$desktopRoot = Split-Path -Parent $PSScriptRoot
$runtimeDirectory = Join-Path $desktopRoot 'runtime'

if (Test-Path -LiteralPath $runtimeDirectory) {
    Write-Host "El runtime ya existe: $runtimeDirectory"
    exit 0
}

if ([string]::IsNullOrWhiteSpace($JavaHome)) {
    throw 'Define JAVA_HOME o ejecuta este script con -JavaHome "C:\Ruta\A\Tu\JDK".'
}

$jlink = Join-Path $JavaHome 'bin\jlink.exe'
if (Test-Path -LiteralPath $jlink) {
    # Incluye Java SE y módulos adicionales usados habitualmente por Spring Boot.
    # El resultado se distribuye dentro del instalador; el usuario final no instala Java.
    & $jlink `
        --add-modules 'java.se,java.instrument,jdk.crypto.ec,jdk.management.agent,jdk.unsupported' `
        --strip-debug `
        --no-header-files `
        --no-man-pages `
        --compress zip-6 `
        --output $runtimeDirectory

    if ($LASTEXITCODE -ne 0) {
        throw 'No se pudo crear el runtime Java optimizado para el instalador.'
    }
}
else {
    # Algunos IDE incluyen solo un runtime, sin jlink. En ese caso se copia el
    # runtime mínimo necesario para que el instalador siga siendo autosuficiente.
    # Se excluyen las herramientas de desarrollo y el navegador JCEF del IDE.
    Write-Host 'jlink no está disponible; se preparará un runtime Java reducido.'
    $runtimeBin = Join-Path $runtimeDirectory 'bin'
    $runtimeLib = Join-Path $runtimeDirectory 'lib'
    New-Item -ItemType Directory -Path $runtimeBin, $runtimeLib | Out-Null

    $excludedBinFiles = @(
        'cef_server.exe', 'chrome_100_percent.pak', 'chrome_200_percent.pak',
        'chrome_elf.dll', 'd3dcompiler_47.dll', 'dxcompiler.dll', 'dxil.dll',
        'gluegen_rt.dll', 'icudtl.dat', 'jcef.dll', 'jcef_helper.dll',
        'jcef_helper.exe', 'jogl_desktop.dll', 'jogl_mobile.dll', 'libcef.dll',
        'libEGL.dll', 'libGLESv2.dll', 'nativewindow_awt.dll', 'nativewindow_win32.dll',
        'newt_head.dll', 'resources.pak', 'shared_mem_helper.dll',
        'v8_context_snapshot.bin', 'vk_swiftshader.dll', 'vk_swiftshader_icd.json',
        'vulkan-1.dll', 'javac.exe', 'javadoc.exe', 'jcmd.exe', 'jdb.exe', 'jfr.exe',
        'jhsdb.exe', 'jinfo.exe', 'jmap.exe', 'jps.exe', 'jrunscript.exe', 'jstack.exe',
        'jstat.exe', 'jwebserver.exe', 'keytool.exe', 'kinit.exe', 'klist.exe',
        'ktab.exe', 'rmiregistry.exe', 'serialver.exe', 'jabswitch.exe',
        'jaccessinspector.exe', 'jaccesswalker.exe'
    )

    Get-ChildItem -LiteralPath (Join-Path $JavaHome 'bin') -File |
        Where-Object { $_.Name -notin $excludedBinFiles } |
        Copy-Item -Destination $runtimeBin -Force

    # java.exe requiere este directorio para cargar la JVM HotSpot.
    Copy-Item -LiteralPath (Join-Path $JavaHome 'bin\server') -Destination $runtimeBin -Recurse -Force

    Get-ChildItem -LiteralPath (Join-Path $JavaHome 'lib') -Force |
        Where-Object { $_.Name -notin @('ct.sym', 'fonts') } |
        Copy-Item -Destination $runtimeLib -Recurse -Force

    foreach ($directoryName in @('conf', 'legal')) {
        $source = Join-Path $JavaHome $directoryName
        if (Test-Path -LiteralPath $source) {
            Copy-Item -LiteralPath $source -Destination (Join-Path $runtimeDirectory $directoryName) -Recurse -Force
        }
    }
    Copy-Item -LiteralPath (Join-Path $JavaHome 'release') -Destination $runtimeDirectory -Force
}
