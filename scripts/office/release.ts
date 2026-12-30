interface IOfficeRelease {
  mac: boolean;
  full: string;
  name: string;
  hash: string;
  urls: string[];
  source: string;
}

// 固定官网完整发布版本和 SHA-256。stable 切换版本后仍可从官方归档获取完全相同的文件。
const sha256: Record<string, string | undefined> = {
  "26.8.3.1-mac-arm64": "66524a2350123ab7dfd48c76be86f3e8e371fb2e2acb606cd0e734e9aa455454",
  "26.8.3.1-win-x64": "0e6918c273eabbdbbd800ee0dacbbf130a14c13c2e4cec861b06dd59e015bf94",
  "25.8.7.3-win-ia32": "e919916a155b062f5c63f0320e4166678ad42db183f85695be74259a59596eea",
  "25.2.7.2-win-x64": "9fdd22f8ea7a92a67de5beaa08588ef6da58c1930ac86fd57c46b0c6d7ca9d34",
  "25.2.7.2-win-ia32": "80339487132640e665a43924dfad16591b3bb150c585cb00d774f6d757b3d04c"
};

/**
 * 按目标平台和系统兼容要求选择已固定校验值的 LibreOffice 安装包。
 * @param platform 目标平台名称。
 * @param arch 目标处理器架构。
 * @param win7 是否使用兼容 Windows 7 的版本。
 * @returns 安装包的完整版本、文件名、校验值、下载地址及对应源码地址。
 */
export default function officeRelease(platform: string, arch: string, win7 = false): IOfficeRelease {
  const mac = platform === "darwin";

  const system = mac ? "mac" : "win";

  const full = win7 ? "25.2.7.2" : (arch === "ia32" ? "25.8.7.3" : "26.8.3.1");

  const hash = sha256[`${full}-${system}-${arch}`];

  if (!hash || (!mac && platform !== "win32")) {
    throw new Error(`没有匹配的 LibreOffice 版本：${platform} ${arch}`);
  }

  const version = full.slice(0, full.lastIndexOf("."));

  const cpu = mac ? "aarch64" : (arch === "ia32" ? "x86" : "x86_64");

  const suffix = mac ? "MacOS_aarch64.dmg" : `Win_${cpu.replace("_", "-")}.msi`;

  const name = `LibreOffice_${version}_${suffix}`;

  const archive = `https://downloadarchive.documentfoundation.org/libreoffice/old/${full}`;

  const urls = [
    `${archive}/${system}/${cpu}/LibreOffice_${full}_${suffix}`
  ];

  if (win7) {

    // Win7 版本已退出 stable。归档不可用时，从 Tranquil IT 的 WAPT 包中提取同一份 MSI。
    const revision = arch === "ia32" ? "39_x86" : "40_x64";

    urls.push(`https://wapt.tranquil.it/store/en/wapt/tis-libreoffice-still_${version}-${revision}_windows_6.1_PROD.wapt`);
  } else {
    urls.unshift(`https://download.documentfoundation.org/libreoffice/stable/${version}/${system}/${cpu}/${name}`);
  }

  return {
    mac,
    full,
    name,
    hash,
    urls,
    source: `${archive}/src/`
  };
}
