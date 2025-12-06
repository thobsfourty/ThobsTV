; NSIS System Requirements Check Script
; Validates system requirements before installation

!include "LogicLib.nsh"
!include "x64.nsh"

; Minimum system requirements
!define MIN_CPU_CORES 2
!define MIN_MEMORY_GB 4
!define MIN_STORAGE_GB 8

; Check if running on 64-bit Windows
Function CheckArchitecture
  ${If} ${RunningX64}
    DetailPrint "Architecture: 64-bit (OK)"
  ${Else}
    MessageBox MB_OK|MB_ICONSTOP "This application requires 64-bit Windows. Installation cannot continue."
    Abort
  ${EndIf}
FunctionEnd

; Check Windows version
Function CheckWindowsVersion
  ; Get Windows version
  ReadRegStr $0 HKLM "SOFTWARE\Microsoft\Windows NT\CurrentVersion" "CurrentVersion"
  
  ${If} $0 >= "10.0"
    DetailPrint "Windows Version: $0 (OK)"
  ${Else}
    MessageBox MB_OK|MB_ICONSTOP "This application requires Windows 10 or later. Installation cannot continue."
    Abort
  ${EndIf}
FunctionEnd

; Check CPU cores
Function CheckCPUCores
  ; Note: NSIS doesn't have built-in CPU detection
  ; This would typically call a custom DLL or external tool
  DetailPrint "Checking CPU cores..."
  
  ; Read from environment or registry
  ReadEnvStr $0 "NUMBER_OF_PROCESSORS"
  
  ${If} $0 >= ${MIN_CPU_CORES}
    DetailPrint "CPU Cores: $0 (OK)"
  ${Else}
    MessageBox MB_YESNO|MB_ICONEXCLAMATION "Your system has $0 CPU cores. ${MIN_CPU_CORES} cores are recommended. Continue anyway?" IDYES continue
    Abort
    continue:
  ${EndIf}
FunctionEnd

; Check available memory
Function CheckMemory
  DetailPrint "Checking system memory..."
  
  ; This would typically use a custom plugin to check actual RAM
  ; For now, we show a warning
  MessageBox MB_YESNO|MB_ICONINFORMATION "Please ensure your system has at least ${MIN_MEMORY_GB}GB of RAM. Continue?" IDYES continue
  Abort
  continue:
FunctionEnd

; Check available disk space
Function CheckDiskSpace
  ; Get installation drive
  StrCpy $0 $INSTDIR 2
  
  ; Check free space (in KB)
  ${GetRoot} "$0" $1
  ${DriveSpace} "$1" "/D=F /S=K" $2
  
  ; Convert to GB
  IntOp $3 $2 / 1048576
  
  ${If} $3 >= ${MIN_STORAGE_GB}
    DetailPrint "Available Storage: $3 GB (OK)"
  ${Else}
    MessageBox MB_OK|MB_ICONSTOP "Insufficient disk space. ${MIN_STORAGE_GB}GB required, $3 GB available. Installation cannot continue."
    Abort
  ${EndIf}
FunctionEnd

; Check for virtualization support
Function CheckVirtualization
  DetailPrint "Checking virtualization support..."
  
  ; This would typically check CPUID or use a custom tool
  ; For now, we show an informational message
  MessageBox MB_OK|MB_ICONINFORMATION "For best performance, ensure hardware virtualization (Intel VT-x or AMD-V) is enabled in your BIOS."
FunctionEnd

; Main system check function
Function PerformSystemCheck
  DetailPrint "=== System Requirements Check ==="
  
  Call CheckArchitecture
  Call CheckWindowsVersion
  Call CheckCPUCores
  Call CheckMemory
  Call CheckDiskSpace
  Call CheckVirtualization
  
  DetailPrint "=== System Check Complete ==="
FunctionEnd

; Run system check before installation
Function .onInit
  Call PerformSystemCheck
FunctionEnd
