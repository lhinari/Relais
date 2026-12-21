; Lancé depuis Windows, le désinstallateur ouvre la fenêtre de Relais (relais.exe --uninstall), qui rappelle
; ensuite ce même programme avec /S. Les options /P et /UPDATE (mise à jour) et /CLASSIC (secours) gardent
; les pages NSIS habituelles.
!define MUI_CUSTOMFUNCTION_UNGUIINIT un.RelaisWindow
Var RelaisArgs

Function un.RelaisWindow
  ${GetParameters} $RelaisArgs
  ${GetOptions} $RelaisArgs "/P" $0
  IfErrors 0 classic
  ${GetOptions} $RelaisArgs "/UPDATE" $0
  IfErrors 0 classic
  ${GetOptions} $RelaisArgs "/CLASSIC" $0
  IfErrors 0 classic
  IfFileExists "$INSTDIR\relais.exe" 0 classic
  ClearErrors
  SetOutPath $TEMP
  Exec '"$INSTDIR\relais.exe" --uninstall'
  IfErrors classic
  Quit
  classic:
FunctionEnd

; Une installation silencieuse n'enregistre pas la langue : sans elle, le désinstallateur commencerait par
; la demander dans une fenêtre à l'ancienne.
!macro NSIS_HOOK_POSTINSTALL
  ReadRegStr $0 HKCU "${MANUPRODUCTKEY}" "Installer Language"
  ${If} $0 == ""
    WriteRegStr HKCU "${MANUPRODUCTKEY}" "Installer Language" $LANGUAGE
  ${EndIf}
!macroend
