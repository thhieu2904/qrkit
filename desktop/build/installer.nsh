; Phần thêm vào bộ cài: trang tích chọn shortcut, tạo và gỡ 2 shortcut ngoài Desktop.
; electron-builder tự nạp file này (build/installer.nsh).

!define SHORTCUT_MAIN "QR Kit"
!define SHORTCUT_SETTINGS "QR Kit - Cài đặt"

!ifndef BUILD_UNINSTALLER
  Var WantMain
  Var WantSettings
  Var ChkMain
  Var ChkSettings
!endif

; Cài cho riêng người dùng hiện tại, không cần quyền quản trị, không hỏi thêm trang nào.
!macro customInstallMode
  StrCpy $isForceCurrentInstall "1"
!macroend

!macro customInit
  StrCpy $WantMain "1"
  StrCpy $WantSettings "1"
!macroend

!macro customPageAfterChangeDir
  !include nsDialogs.nsh
  Page custom ShortcutPage ShortcutPageLeave

  Function ShortcutPage
    !insertmacro MUI_HEADER_TEXT "Biểu tượng ngoài màn hình chính" "Chọn biểu tượng cần tạo rồi bấm Cài đặt."
    nsDialogs::Create 1018
    Pop $0
    ${If} $0 == error
      Abort
    ${EndIf}
    ${NSD_CreateCheckbox} 0 8u 100% 12u "Tạo biểu tượng “${SHORTCUT_MAIN}”"
    Pop $ChkMain
    ${NSD_CreateLabel} 14u 21u 95% 12u "Mở bảng mã QR toàn màn hình cho người dân quét."
    Pop $0
    ${NSD_CreateCheckbox} 0 42u 100% 12u "Tạo biểu tượng “${SHORTCUT_SETTINGS}”"
    Pop $ChkSettings
    ${NSD_CreateLabel} 14u 55u 95% 20u "Mở thẳng phần Cài đặt (có mật khẩu) để thêm, sửa, bật tắt mã."
    Pop $0
    ${If} $WantMain == "1"
      ${NSD_Check} $ChkMain
    ${EndIf}
    ${If} $WantSettings == "1"
      ${NSD_Check} $ChkSettings
    ${EndIf}
    nsDialogs::Show
  FunctionEnd

  Function ShortcutPageLeave
    ${NSD_GetState} $ChkMain $WantMain
    ${NSD_GetState} $ChkSettings $WantSettings
  FunctionEnd
!macroend

!macro customInstall
  ${If} $WantMain == "1"
    CreateShortCut "$DESKTOP\${SHORTCUT_MAIN}.lnk" "$INSTDIR\${APP_EXECUTABLE_FILENAME}"
  ${EndIf}
  ${If} $WantSettings == "1"
    CreateShortCut "$DESKTOP\${SHORTCUT_SETTINGS}.lnk" "$INSTDIR\${APP_EXECUTABLE_FILENAME}" "--cai-dat"
  ${EndIf}
!macroend

!macro customUnInstall
  Delete "$DESKTOP\${SHORTCUT_MAIN}.lnk"
  Delete "$DESKTOP\${SHORTCUT_SETTINGS}.lnk"
!macroend
