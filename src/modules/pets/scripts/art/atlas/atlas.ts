/** 将矢量分件排版、着色并栅格化成透明图集。 */
import sharp from "sharp";

import type ICoat from "../../../renderer/avatar/types/ICoat";
import type ILayer from "../types/ILayer";
import type IFrame from "../types/IFrame";

interface IPackedLayer extends ILayer {
  origin: [u: number, v: number];
}

interface ITexture {
  png: Buffer;
  layers: IFrame[];
}

const size = 2048;

const gap = 14;

/**
 * 逐级降低采样比例直到所有分件都能排入图集，并记录各自的纹理起点。
 * @param layers 待排版的图层。
 * @returns 全部图层共用的采样比例。
 */
function pack(layers: IPackedLayer[]): number {
  const sorted = layers.toSorted((a, b) => {
    return b.box[3] - a.box[3];
  });

  for (let scale = 4; scale >= 2; scale -= 0.25) {
    let x = gap;

    let y = gap;

    let row = 0;

    for (const layer of sorted) {
      const [
        w,
        h
      ] = layer.box.slice(2);

      if (x + w * scale + gap > size) {
        x = gap;
        y += row + gap * 2;
        row = 0;
      }

      layer.origin = [
        x,
        y
      ];
      row = Math.max(row, h * scale);
      x += w * scale + gap * 2;
    }

    if (y + row + gap <= size) {
      return scale;
    }
  }

  throw new Error("贴图超出图集");
}

/**
 * 将原创矢量分层排入单张纹理，保留每个部件的局部坐标和纹理范围。
 * @param artwork 由远到近排列的图层。
 * @param colors 默认毛色和局部颜色。
 * @returns 透明纹理和按顺序排列的部件。
 */
export default async function atlas(artwork: ILayer[], colors: ICoat): Promise<ITexture> {
  const layers = artwork.map((layer): IPackedLayer => {
    return {
      ...layer,
      origin: [
        0,
        0
      ]
    };
  });

  const scale = pack(layers);

  const defs = Object.entries({
    ...colors
  }).
      filter(([
        , v
      ]) => {
        return typeof v === "string" && v.startsWith("#");
      }).
      map(([
        id,
        color
      ]) => {
        return `<linearGradient id="${id}" x2=".21" y2="1"><stop stop-color="${color}"/><stop offset=".65" stop-color="${color}"/><stop offset="1" stop-color="${color}" stop-opacity=".99"/></linearGradient>`;
      }).
      join("");

  const art = layers.
      map(({
        box, svg, origin
      }) => {
        const [
          x,
          y
        ] = box;

        const [
          u,
          v
        ] = origin;

        return `<g transform="translate(${u} ${v}) scale(${scale}) translate(${-x} ${-y})">${svg}</g>`;
      }).
      join("");

  const source = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" stroke-linecap="round" stroke-linejoin="round"><defs>
    ${defs}
    <linearGradient id="cream" x2=".08" y2="1"><stop stop-color="#fffaed" stop-opacity=".72"/><stop offset=".6" stop-color="#fff9ed" stop-opacity=".98"/><stop offset="1" stop-color="#ffebd6" stop-opacity=".88"/></linearGradient>
    <linearGradient id="shade" x2=".12" y2="1"><stop stop-color="#fff2c8" stop-opacity=".46"/><stop offset=".45" stop-color="#fff9ec" stop-opacity="0"/><stop offset=".76" stop-color="#c75830" stop-opacity=".11"/><stop offset="1" stop-color="#843d46" stop-opacity=".32"/></linearGradient>
    <radialGradient id="velvet" cx=".43" cy=".39" r=".65">
      <stop stop-color="#ffe8bc" stop-opacity=".08"/><stop offset=".6" stop-color="#fff3dd" stop-opacity="0"/>
      <stop offset=".85" stop-color="#ae5336" stop-opacity=".21"/><stop offset="1" stop-color="#6e3238" stop-opacity=".45"/>
    </radialGradient>
    <linearGradient id="rim" x2=".28" y2="1"><stop stop-color="#fff4d4" stop-opacity=".92"/><stop offset=".45" stop-color="#fffaf0" stop-opacity=".12"/><stop offset="1" stop-color="#fff2c6" stop-opacity=".5"/></linearGradient>
    <linearGradient id="ruff" x2="0" y2="1">
      <stop stop-color="#653032" stop-opacity=".36"/><stop offset=".34" stop-color="#a35231" stop-opacity=".24"/>
      <stop offset=".68" stop-color="#ffe9d5" stop-opacity="0"/><stop offset="1" stop-color="#a95241" stop-opacity=".32"/>
    </linearGradient>
    <linearGradient id="pink" x2=".23" y2="1"><stop stop-color="#cd6460"/><stop offset="1" stop-color="#ffc0a1"/></linearGradient>
    <radialGradient id="gloss" cx=".42" cy=".23" r=".8"><stop stop-color="white" stop-opacity=".58"/><stop offset=".6" stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="#552431" stop-opacity=".28"/></radialGradient>
    <radialGradient id="blush"><stop stop-color="#ff7b67" stop-opacity=".85"/><stop offset=".55" stop-color="#ff8e78" stop-opacity=".55"/><stop offset="1" stop-color="#ff916b" stop-opacity="0"/></radialGradient>
    <linearGradient id="pupil" x2=".1" y2="1"><stop stop-color="#211529"/><stop offset=".54" stop-color="#302032" stop-opacity=".7"/><stop offset="1" stop-color="#121947" stop-opacity="0"/></linearGradient>
    <radialGradient id="shadow"><stop stop-color="#402432" stop-opacity=".46"/><stop offset=".52" stop-color="#492732" stop-opacity=".26"/><stop offset="1" stop-color="#482535" stop-opacity="0"/></radialGradient>
  </defs>${art}</svg>`;

  return {
    png: await sharp(Buffer.from(source)).png().toBuffer(),
    layers: layers.map(({
      id, box, origin
    }): IFrame => {
      return {
        id,
        box,
        frame: [
          ...origin,
          box[2] * scale,
          box[3] * scale
        ]
      };
    })
  };
}
