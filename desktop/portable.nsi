Unicode true
Name "We're Getting There"
OutFile "game.exe"
RequestExecutionLevel user
SilentInstall silent
SetCompressor zlib
SetDatablockOptimize off
CRCCheck force
AutoCloseWindow true
ShowInstDetails nevershow
Section
  StrCpy $INSTDIR "$LOCALAPPDATA\Philly Local\builds\${REV}"
  IfFileExists "$INSTDIR\complete" 0 unpack
  IfFileExists "$INSTDIR\game.exe" launch unpack
unpack:
  Banner::show /NOUNLOAD "Preparing We're Getting There for first launch..."
  SetOutPath "$INSTDIR"
  SetOverwrite on
  ClearErrors
  File /r "winfiles\*.*"
  IfErrors failed
  FileOpen $0 "$INSTDIR\complete" w
  FileWrite $0 "${REV}"
  FileClose $0
  Banner::destroy
launch:
  SetOutPath "$INSTDIR"
  ClearErrors
  Exec '"$INSTDIR\game.exe"'
  IfErrors failed done
failed:
  MessageBox MB_OK|MB_ICONSTOP "The game could not start. Check free disk space and try again."
  SetErrorLevel 1
done:
SectionEnd
