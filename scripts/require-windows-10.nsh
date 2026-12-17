!ifndef BUILD_UNINSTALLER
  # WinVer.nsh 使用 GetVersionEx，清单须声明支持 Windows 10 才能正确识别 Windows 10/11。
  ManifestSupportedOS all

  # 在架构检查和卸载已有版本之前拦截。静默安装不弹窗，退出码 1150 表示系统版本过低。
  !macro preInit
    ${IfNot} ${AtLeastWin10}
      MessageBox MB_OK|MB_ICONSTOP "此安装包需要 Windows 10 或更高版本，安装已取消。$\r$\n$\r$\nWindows 7 SP1 用户请按系统位数下载兼容版：$\r$\n64 位请选择 Win7-x64，32 位请选择 Win7-ia32。" /SD IDOK
      SetErrorLevel 1150
      Quit
    ${EndIf}
  !macroend
!endif
