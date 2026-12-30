import sharp from "sharp";

const size = 2048;

const gap = 14;

function pack(layers) {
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

function mesh(layer, scale) {
  const {
    id, parent, box, params = [], warp, fade, columns = 1, rows = 1, origin
  } = layer;

  const [
    left,
    top,
    w,
    h
  ] = box;

  const indices = [];

  const uvs = [];

  const points = [];

  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= columns; i++) {
      const x = (i * w) / columns;

      const y = (j * h) / rows;

      const k = points.length;

      if (i < columns && j < rows) {
        indices.push(k, k + columns + 1, k + 1, k + 1, k + columns + 1, k + columns + 2);
      }

      uvs.push((origin[0] + x * scale) / size, (origin[1] + y * scale) / size);
      points.push([
        left + x,
        top + y
      ]);
    }
  }

  return {
    id,
    parent,
    uvs,
    indices,
    params,
    form: p => {
      return {
        positions: warp
          ? points.flatMap(([
            x,
            y
          ]) => {
            return warp(x, y, p);
          })
          : points.flat(),
        opacity: fade ? fade(p) : 1
      };
    }
  };
}

/**
 * 将原创矢量分层排入单张纹理，各网格保留独立的局部坐标和可编辑关键形。
 * @param layers 由远到近排列的图层。
 * @param colors 首次加载和第三方查看器使用的默认色。
 * @returns 透明纹理和相同顺序的网格。
 */
export default async function atlas(layers, colors) {
  const scale = pack(layers);

  const defs = Object.entries(colors).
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
    <linearGradient id="cream" x2="0" y2="1"><stop stop-color="#fff8eb" stop-opacity=".38"/><stop offset=".51" stop-color="#fff8eb" stop-opacity=".92"/><stop offset="1" stop-color="#ffebd6" stop-opacity=".82"/></linearGradient>
    <linearGradient id="shade" x2=".12" y2="1"><stop stop-color="#fff9d5" stop-opacity=".48"/><stop offset=".42" stop-color="#fff9ec" stop-opacity="0"/><stop offset=".78" stop-color="#bf562d" stop-opacity=".08"/><stop offset="1" stop-color="#7b3340" stop-opacity=".34"/></linearGradient>
    <linearGradient id="pink" x2=".23" y2="1"><stop stop-color="#cd6460"/><stop offset="1" stop-color="#ffc0a1"/></linearGradient>
    <radialGradient id="gloss" cx=".42" cy=".23" r=".8"><stop stop-color="white" stop-opacity=".58"/><stop offset=".6" stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="#552431" stop-opacity=".28"/></radialGradient>
    <radialGradient id="blush"><stop stop-color="#ff6b68" stop-opacity=".85"/><stop offset="1" stop-color="#ff8e82" stop-opacity="0"/></radialGradient>
    <linearGradient id="pupil" x2=".1" y2="1"><stop stop-color="#211529"/><stop offset=".54" stop-color="#302032" stop-opacity=".7"/><stop offset="1" stop-color="#121947" stop-opacity="0"/></linearGradient>
    <radialGradient id="shadow"><stop stop-color="#4b2522" stop-opacity=".44"/><stop offset="1" stop-color="#682934" stop-opacity="0"/></radialGradient>
  </defs>${art}</svg>`;

  return {
    png: await sharp(Buffer.from(source)).png().toBuffer(),
    meshes: layers.map(layer => {
      return mesh(layer, scale);
    })
  };
}
