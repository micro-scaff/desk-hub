import {
  Document,
  Packer,
  Paragraph,
  Tab,
  TextRun
} from "docx";

import type {
  ITextPage
} from "@/shared/pdf/types";

/** 使用可编辑的文字段落重排内容，按来源页插入分页符。 */
export default async function writeWord(pages: ITextPage[]): Promise<Uint8Array> {
  const paragraphs = pages.flatMap((page, index) => {
    const rows = page.rows.length > 0 ? page.rows : [
      [
        ""
      ]
    ];

    return rows.map((row, line) => {
      return new Paragraph({
        pageBreakBefore: index > 0 && line === 0,
        spacing: {
          after: 80
        },
        children: row.map((cell, column) => {
          return new TextRun({
            children: column ? [
              new Tab(),
              cell
            ] : [
              cell
            ],
            size: 22
          });
        })
      });
    });
  });

  const doc = new Document({
    creator: "DeskHub",
    sections: [
      {
        children: paragraphs
      }
    ]
  });

  return new Uint8Array(await Packer.toArrayBuffer(doc));
}
