import {
  strToU8,
  zipSync
} from "fflate";
import {
  decodePDFRawStream,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFRawStream
} from "pdf-lib";

import assert from "node:assert/strict";
import {
  existsSync
} from "node:fs";
import {
  join
} from "node:path";

import convertOffice from "@/shared/office/main/convertOffice";
import writeWord from "@/modules/pdf/word/services/writeWord";

const text = "DeskHub 文档测试";

// 单页 16:9 演示文稿，只有一个文本框。打包自检无需下载测试文档。
function presentation(): Uint8Array {
  // eslint-disable-next-line unicorn/prefer-https -- OOXML 固定命名空间标识，不会访问该地址。
  const ns = "http://schemas.openxmlformats.org";

  const type = "application/vnd.openxmlformats-officedocument.presentationml";

  const rel = `${ns}/officeDocument/2006/relationships`;

  const ppt = `${ns}/presentationml/2006/main`;

  function link(kind: string, target: string): Uint8Array {
    return strToU8(`<Relationships xmlns="${ns}/package/2006/relationships">
      <Relationship Id="rId1" Type="${rel}/${kind}" Target="${target}"/>
    </Relationships>`);
  }

  return zipSync({
    "[Content_Types].xml": strToU8(`<Types xmlns="${ns}/package/2006/content-types">
      <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
      <Default Extension="xml" ContentType="application/xml"/>
      <Override PartName="/ppt/presentation.xml" ContentType="${type}.presentation.main+xml"/>
      <Override PartName="/ppt/slides/slide1.xml" ContentType="${type}.slide+xml"/>
    </Types>`),
    "_rels/.rels": link("officeDocument", "ppt/presentation.xml"),
    "ppt/_rels/presentation.xml.rels": link("slide", "slides/slide1.xml"),
    "ppt/presentation.xml": strToU8(`<p:presentation xmlns:p="${ppt}" xmlns:r="${rel}">
      <p:sldIdLst><p:sldId id="256" r:id="rId1"/></p:sldIdLst>
      <p:sldSz cx="12192000" cy="6858000"/>
    </p:presentation>`),
    "ppt/slides/slide1.xml": strToU8(`<p:sld xmlns:p="${ppt}" xmlns:a="${ns}/drawingml/2006/main">
      <p:cSld><p:spTree><p:sp>
        <p:nvSpPr><p:cNvPr id="2" name="Title"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="100000" y="100000"/><a:ext cx="9000000" cy="2000000"/></a:xfrm></p:spPr>
        <p:txBody><a:bodyPr/><a:p><a:r><a:t>${text}</a:t></a:r></a:p></p:txBody>
      </p:sp></p:spTree></p:cSld>
    </p:sld>`)
  });
}

// 无法找到中文字体时，多字可能共用同一个空白字形。除页数外，还检查 PDF 的字形映射。
function verifyFonts(doc: PDFDocument): void {
  const maps: string[] = [];

  for (const [
    , object
  ] of doc.context.enumerateIndirectObjects()) {
    if (!(object instanceof PDFDict)) {
      continue;
    }

    const cmap = object.lookup(PDFName.of("ToUnicode"));

    if (cmap) {
      assert.ok(cmap instanceof PDFRawStream, "内置 LibreOffice 输出的字形映射无效");
      maps.push(Buffer.from(decodePDFRawStream(cmap).decode()).toString().toLowerCase());
    }
  }

  const cjk = process.platform === "darwin" || existsSync(join(process.env.SystemRoot ?? "", "Fonts", "msyh.ttc"));

  const sample = cjk ? text.replace(" ", "") : "DeskHub";

  for (const char of sample) {
    const point = char.codePointAt(0);

    assert.ok(point !== undefined);
    const code = point.toString(16).padStart(4, "0");

    assert.ok(maps.some(map => {
      return map.includes(`<${code}>`);
    }), `内置 LibreOffice 排版缺少字形 ${char}`);
  }
}

async function check(engine: string, name: string, bytes: Uint8Array, pages: number): Promise<void> {
  const result = await convertOffice(engine, name, bytes, new AbortController().signal);

  const doc = await PDFDocument.load(result);

  assert.equal(doc.getPageCount(), pages);
  verifyFonts(doc);
  console.info(`已验证内置引擎 ${name} → PDF`);
}

if (import.meta.main) {
  const engine = process.argv.at(2);

  assert.ok(engine, "请指定需要验证的 LibreOffice 程序路径");
  const pages = [
    1,
    2
  ].map(number => {
    return {
      number,
      scanned: false,
      rows: [
        [
          text
        ]
      ]
    };
  });

  await check(engine, "sample.docx", await writeWord(pages), pages.length);
  await check(engine, "sample.pptx", presentation(), 1);
}
