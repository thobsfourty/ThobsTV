; NSIS Custom Installer Script
; Handles installation process with first-run setup

!include "MUI2.nsh"

; Custom pages
Page custom FirstRunSetupPage FirstRunSetupPageLeave

; First-run setup page
Function FirstRunSetupPage
  !insertmacro MUI_HEADER_TEXT "First Run Setup" "Configure your Android Emulator"
  
  nsDialogs::Create 1018
  Pop $0
  
  ${NSD_CreateLabel} 0 0 100% 20u "The Android Emulator will download required system images on first run."
  Pop $0
  
  ${NSD_CreateLabel} 0 30u 100% 20u "This may take several minutes depending on your internet connection."
  Pop $0
  
  ${NSD_CreateCheckbox} 0 60u 100% 12u "Download Android 13 system image (Recommended)"
  Pop $1
  ${NSD_Check} $1
  
  ${NSD_CreateCheckbox} 0 80u 100% 12u "Enable GPU hardware acceleration"
  Pop $2
  ${NSD_Check} $2
  
  ${NSD_CreateCheckbox} 0 100u 100% 12u "Create desktop shortcut"
  Pop $3
  ${NSD_Check} $3
  
  nsDialogs::Show
FunctionEnd

Function FirstRunSetupPageLeave
  ; Save user preferences for first run
  ${NSD_GetState} $1 $0
  ${If} $0 == ${BST_CHECKED}
    WriteINIStr "$INSTDIR\config\installer.ini" "Setup" "DownloadImage" "true"
  ${Else}
    WriteINIStr "$INSTDIR\config\installer.ini" "Setup" "DownloadImage" "false"
  ${EndIf}
  
  ${NSD_GetState} $2 $0
  ${If} $0 == ${BST_CHECKED}
    WriteINIStr "$INSTDIR\config\installer.ini" "Setup" "EnableGPU" "true"
  ${Else}
    WriteINIStr "$INSTDIR\config\installer.ini" "Setup" "EnableGPU" "false"
  ${EndIf}
FunctionEnd

; Post-installation actions
Function .onInstSuccess
  DetailPrint "Installation completed successfully"
  DetailPrint "Starting first-run setup wizard..."
  
  ; Create first-run marker
  FileOpen $0 "$INSTDIR\config\first-run-pending.txt" w
  FileWrite $0 "First run setup pending"
  FileClose $0
  
  ; Show completion message
  MessageBox MB_OK "Android Emulator has been installed successfully.$\n$\nThe first-run setup wizard will launch when you start the emulator for the first time."
FunctionEnd

; Uninstaller
Section "Uninstall"
  ; Remove application files
  RMDir /r "$INSTDIR\dist"
  RMDir /r "$INSTDIR\android-components"
  RMDir /r "$INSTDIR\node_modules"
  
  ; Ask about user data
  MessageBox MB_YESNO "Do you want to remove user data and configuration files?" IDNO skipUserData
  RMDir /r "$INSTDIR\config"
  RMDir /r "$INSTDIR\android-images"
  RMDir /r "$INSTDIR\user-data"
  skipUserData:
  
  ; Remove shortcuts
  Delete "$DESKTOP\Android Emulator.lnk"
  Delete "$SMPROGRAMS\Android Emulator\Android Emulator.lnk"
  Delete "$SMPROGRAMS\Android Emulator\Uninstall.lnk"
  RMDir "$SMPROGRAMS\Android Emulator"
  
  ; Remove uninstaller
  Delete "$INSTDIR\Uninstall.exe"
  
  ; Remove installation directory if empty
  RMDir "$INSTDIR"
  
  ; Remove registry keys
  DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\AndroidEmulator"
  DeleteRegKey HKLM "Software\AndroidEmulator"
  
  MessageBox MB_OK "Android Emulator has been uninstalled."
SectionEnd
