!ifndef BUILD_UNINSTALLER
  # WinVer.nsh 使用 GetVersionEx，清单须声明支持 Windows 10 才能正确识别 Windows 10/11。
  ManifestSupportedOS all

  # 在架构检查和卸载已有版本之前拦截。静默安装不弹窗，退出码 1150 表示系统版本过低。
  !macro preInit
    ${IfNot} ${AtLeastWin10}
      MessageBox MB_OK|MB_ICONSTOP "此安装包需要 Windows 10 或更高版本，安装已取消。$\r$\n$\r$\n如果使用 Windows 7 SP1，请在「计算机 → 属性 → 系统类型」查看系统位数，再下载「Windows 7 SP1 64 位」或「Windows 7 SP1 32 位」安装包。" /SD IDOK
      SetErrorLevel 1150
      Quit
    ${EndIf}
  !macroend
!endif
